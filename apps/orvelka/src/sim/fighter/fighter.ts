import { updateAction } from "#/sim/action/index.ts";
import { fulfil, settle } from "#/sim/ask.ts";
import { alive, isFree, isReacting } from "#/sim/condition.ts";
import { pickTarget } from "#/sim/create.ts";
import { recall, wearForm } from "#/sim/form.ts";
import { breakStand, type Hit } from "#/sim/hit/index.ts";
import { BTN } from "#/sim/input.ts";
import { reloadAll } from "#/sim/magazine.ts";
import { updateMelee } from "#/sim/melee/index.ts";
import { HOP, updateBody } from "#/sim/move/index.ts";
import { ORDER, ST, emit, type Fighter, type World } from "#/sim/state.ts";
import { CMD, SYSTEM } from "#/tuning/index.ts";
import { command } from "./command.ts";
import { runNext } from "./planned.ts";

function answer(w: World, f: Fighter): void {
  const { input } = f;
  if (input.ask.cmd !== CMD.none) settle(input, command(w, f));
}

const mashesBurst = (w: World, f: Fighter): boolean =>
  f.input.ask.cmd === CMD.burst &&
  w.haltBy === f.slot &&
  w.halt > SYSTEM.ex.halt - SYSTEM.ex.superMash;

export function readSignals(w: World, f: Fighter): void {
  const i = f.input;
  if (f.state === ST.dead) return;
  if (i.searchHit) {
    f.target = pickTarget(w, f, f.target);
    emit(w, "search", f, 0, "", f.target);
  }
  if (i.orderHit) {
    f.order = i.y > 0 ? ORDER.forward : i.y < 0 ? ORDER.back : i.x !== 0 ? ORDER.free : ORDER.focus;
    emit(w, "order", f, f.order);
  }
  if (i.jumpEdge && isReacting(f)) f.ukemiPress = SYSTEM.input.ukemiBuffer - (w.halt > 0 ? 1 : 0);
  if (mashesBurst(w, f)) fulfil(i);
}

export function stepFighter(w: World, f: Fighter, hits: Hit[]): boolean {
  const i = f.input;
  if (f.state === ST.dead) return false;
  readSignals(w, f);
  const t = w.fighters.find((o) => o.slot === f.target);
  if (t && !alive(t)) {
    f.targetHold++;
    if (f.targetHold > SYSTEM.input.retargetDelay) {
      const next = pickTarget(w, f, f.target);
      if (next !== f.target) f.target = next;
      f.targetHold = 0;
    }
  } else f.targetHold = 0;

  reloadAll(w, f);
  if (f.invincibleLeft > 0) f.invincibleLeft--;
  if (f.guardCooldown > 0) f.guardCooldown--;
  if (f.guardBuff > 0) f.guardBuff--;
  if (f.slowLeft > 0) f.slowLeft--;
  if (f.state === ST.morph) f.fold = Math.min(SYSTEM.morph.foldFrames, f.fold + 1);
  else if (f.fold > 0) {
    if (f.fold === SYSTEM.morph.foldFrames) emit(w, "morph", f, 0);
    f.fold--;
  }
  if (f.state === ST.knock || f.state === ST.down) recall(w, f);
  wearForm(w, f);
  if (f.burstLeft > 0) {
    f.burstLeft--;
    if (f.burstLeft === 0) emit(w, "burstEnd", f);
  }
  if (f.standLeft > 0 && --f.standLeft === 0) {
    breakStand(f);
    emit(w, "standEnd", f);
  }
  if (!isReacting(f)) {
    f.sinceHurt++;
    if (f.sinceHurt > SYSTEM.damage.resetFrames && (f.correction || f.downValue || f.comboDamage)) {
      f.correction = 0;
      f.downValue = 0;
      f.comboDamage = 0;
    }
    if (f.sinceHurt > SYSTEM.react.flinchFrames) f.flinch = 0;
  }
  if (!isReacting(f)) f.ukemiPress = 0;
  else if (f.ukemiPress > 0 && !(i.btn & BTN.jump))
    f.ukemiPress =
      f.ukemiPress === SYSTEM.input.ukemiBuffer &&
      f.state === ST.knock &&
      f.stateFrame < SYSTEM.input.ukemiAfter
        ? 0
        : f.ukemiPress - 1;
  if (f.hitstop > 0) {
    f.hitstop--;
    if (i.ask.cmd === CMD.burst) answer(w, f);
    return false;
  }
  if (f.boost <= 0 && !f.grounded && isFree(f)) f.airborneOver++;
  if (f.airborneOver < SYSTEM.move.overheatPenalty) answer(w, f);
  runNext(w, f);
  if (f.restLeft > 0) f.restLeft--;
  updateBody(w, f);
  if (f.stepRest > 0 && f.state !== ST.step)
    f.stepRest =
      !f.meleeKey &&
      !f.action &&
      (f.state === ST.stepEnd || f.state === ST.ground || f.state === ST.fall)
        ? f.stepRest - 1
        : 0;
  if (f.hop && ++f.hopAge === SYSTEM.input.hopSettled)
    emit(w, "jump", f, f.hop === HOP.low ? 2 : 1);
  if (f.meleeKey) updateMelee(w, f, hits);
  else if (f.action) updateAction(w, f, hits);
  return true;
}
