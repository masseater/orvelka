import { len2 } from "#/math.ts";
import {
  aimedAt,
  BTN,
  dashCost,
  fixed,
  forksNow,
  meleeOf,
  moveKey,
  NEUTRAL,
  routeLive,
  routeOpen,
  rushRate,
  spec,
  ST,
  stageOf,
  stageTiming,
  type Fighter,
} from "#/sim/index.ts";
import { arrival, isMelee, type Fork } from "#/tuning/index.ts";
import { BOOK, BUTTONS, LEVER, PLAYS } from "./book.ts";
import { awaitsPress, chordIsSettled, padOf, repeat, tapButton, type X } from "./buttons.ts";
import {
  afterHits,
  bestValue,
  delayed,
  meleeTurnsFrom,
  nextMovesFrom,
  strokeOf,
  valueNow,
  type NextMove,
  type Stroke,
  type Wound,
} from "./combo.ts";
import type { Kit, Weighted } from "./kit.ts";
import { autofireFrames, chargeShotCuts, hasAmmo, isCharged, perform } from "./perform.ts";
import { framesToHit, type Moment, type Scene } from "./scene.ts";
import { dash, hop, planStep } from "./steps.ts";
import { valueOf } from "./value.ts";

export function comboTime(kit: Kit, now: Moment): number {
  const { me, seen } = now;
  const W = kit.weights.combo;
  const other = seen.foes.find((foe) => foe.slot !== aimedAt(me));
  if (
    !other ||
    other.untouchable ||
    other.state === ST.dead ||
    (other.state >= ST.stagger && other.state <= ST.getUp)
  )
    return W.timeWhenOtherFoeIsOut;
  const d = len2(other.x - me.x, other.z - me.z);
  if (d > other.lockRange + 20) return W.timeWhenOtherFoeIsFar;
  const hurries = other.target === me.slot || kit.mind.tactic === "helpMate";
  return (hurries ? W.timeBeforeCut : W.timeWhenOtherFoeLooksAway) + d * W.timePerUnitToOtherFoe;
}

const valueOfLeaving = (kit: Kit, me: Fighter, wound: Wound, time: number): number =>
  valueNow({ ...wound, at: kit.weights.combo.leavingTakes }, time, me.boost);

export function superStroke(scene: Scene): Stroke {
  const { me } = scene;
  const last = spec(me).actions.super;
  const stroke = strokeOf(last);
  return delayed(
    stroke,
    (isMelee(last)
      ? arrival(last, scene.distance, rushRate(me))
      : framesToHit(PLAYS.get(last.id)!, scene)) - stroke.blows[0]!.at,
  );
}

function takeFork(kit: Kit, me: Fighter, fork: Fork): number {
  if (!isMelee(fork.to)) kit.mind.autofireLeft = autofireFrames(kit, fork.to);
  return tapButton(
    kit,
    me,
    fork.lever === "side" ? kit.mind.leverX || 1 : 0,
    fork.lever === "fore" ? 1 : fork.lever === "back" ? -1 : 0,
    BUTTONS[fork.press],
  );
}

function takeNextMove(kit: Kit, me: Fighter, next: NextMove): number {
  const { mind } = kit;
  if (next.fork) return takeFork(kit, me, next.fork);
  const [side, y] = LEVER[next.turn ?? "n"];
  const x: X = side ? mind.leverX || 1 : 0;
  if (!next.step) return tapButton(kit, me, x, y, BTN.melee);
  mind.plannedPads = [
    ...planStep(kit, me, mind.leverX || 1, 0, kit.pressFrames()),
    ...repeat(kit.pressFrames(), padOf(x, y, BTN.melee)),
  ];
  return mind.plannedPads.shift()!;
}

export function forkFromAction(kit: Kit, scene: Scene): number | undefined {
  const { w, me } = scene;
  const { skill } = kit;
  for (const fork of forksNow(me)) {
    const landed = (fork.when ?? "hit") === "hit";
    if (landed && !me.hitsLanded) continue;
    const key = `fork ${fork.to.id}.${w.frame - me.moveFrame}`;
    if (landed) {
      const { foeWound } = kit.mind;
      if (!foeWound || !kit.decides(key, 0.5 + 0.5 * skill.avoidsWaste)) continue;
      const time = comboTime(kit, scene);
      if (
        bestValue(
          me.machine,
          me.mode,
          me.burstLeft > 0,
          fork.key,
          0,
          afterHits(strokeOf(fork.to), foeWound, time),
          time,
          me.boost,
        ) > valueOfLeaving(kit, me, foeWound, time)
      )
        return takeFork(kit, me, fork);
      continue;
    }
    if (isMelee(fork.to)) continue;
    const value = valueOf(kit, scene, PLAYS.get(fork.to.id)!, scene.opening, true);
    if (value > 0 && kit.decides(key, Math.min(0.95, value / 4))) return takeFork(kit, me, fork);
  }
  return undefined;
}

export function continueCombo(kit: Kit, scene: Scene): number | undefined {
  const { me } = scene;
  const { skill } = kit;
  const { foeWound } = kit.mind;
  if (!foeWound || foeWound.hp <= 0) return undefined;
  const time = comboTime(kit, scene);
  const valueAfter = (key: string, stage: number, stroke: Stroke, boost: number): number =>
    bestValue(
      me.machine,
      me.mode,
      me.burstLeft > 0,
      key,
      stage,
      afterHits(stroke, foeWound, time),
      time,
      boost,
    );
  const bag: Weighted<() => number> = [];
  const untilFinish = me.meleeKey ? Math.max(0, stageTiming(me).past - me.moveFrame) : 0;
  const shotReleasesCharge = isCharged(me, BTN.shot);
  const forkButtons = forksNow(me).map((fork) => BUTTONS[fork.press]);
  for (const next of nextMovesFrom(
    me.machine,
    me.mode,
    me.burstLeft > 0,
    moveKey(me),
    me.meleeStage,
    me.boost,
  ))
    if (!shotReleasesCharge || next.fork?.press !== "main")
      bag.push([
        () => takeNextMove(kit, me, next),
        valueAfter(next.key, next.stage, next.stroke, next.boost),
      ]);
  const meleeTurns = meleeTurnsFrom(me.machine, me.mode, moveKey(me), me.meleeStage);
  for (const play of BOOK[me.machine]![me.mode]!) {
    if (
      !play.charged &&
      (forkButtons.includes(play.btn) || (shotReleasesCharge && play.btn === BTN.shot))
    )
      continue;
    if (
      play.power <= 0 ||
      play.aim === "setup" ||
      !hasAmmo(me, play) ||
      scene.distance < play.near * 0.5 ||
      (play.key === "melee.b" && !meleeTurns.includes("b")) ||
      (play.charged
        ? play.btn !== BTN.shot || !isCharged(me, play.btn) || !chargeShotCuts(me)
        : !routeOpen(me, play.key) && (!untilFinish || !routeLive(me, play.key)))
    )
      continue;
    const open = play.charged || routeOpen(me, play.key);
    bag.push([
      () => (open ? perform(kit, me, play) : NEUTRAL),
      valueAfter(
        play.key,
        0,
        open ? strokeOf(play.def) : delayed(strokeOf(play.def), untilFinish),
        me.boost,
      ),
    ]);
  }
  if (me.burstLeft > 0 && !me.superUsed)
    bag.push([() => padOf(0, 0, BTN.burst), valueAfter("super", 0, superStroke(scene), me.boost)]);
  const leaving = valueOfLeaving(kit, me, foeWound, time);
  const best = bag.reduce((n, [, v]) => Math.max(n, v), leaving);
  const tolerance = kit.weights.combo.acceptsDamageBelowBest + 80 * (1 - skill.avoidsWaste);
  const pick = kit.pickWeighted(
    bag.map(([go, v]): [() => number, number] => [go, Math.max(0, v - best + tolerance)]),
    untilFinish ? kit.rollOf(`combo ${me.meleeStage}.${me.meleeKey}.${foeWound.taken}`) : undefined,
  );
  return best > leaving && pick ? pick() : undefined;
}

export function swing(kit: Kit, scene: Scene): number {
  const { w, me } = scene;
  const { skill, mind } = kit;
  const now = stageOf(me);
  if (!now || awaitsPress(me) || fixed(me) || !chordIsSettled(me)) return NEUTRAL;
  const { foeWound } = mind;
  const { link, past } = stageTiming(me);
  if (!me.hitsLanded || !foeWound) {
    if (
      me.moveFrame < past + mind.pauseAfterFiring ||
      !kit.decides(
        `whiff ${w.frame - me.moveFrame}`,
        kit.weights.combo.dashesOutOfWhiff * skill.avoidsWaste,
      )
    )
      return NEUTRAL;
    const evasiveMove = BOOK[me.machine]![me.mode]!.find(
      (play) =>
        play.aim === "flee" &&
        play.def.glide?.toward === "lever" &&
        !play.lever &&
        hasAmmo(me, play) &&
        routeOpen(me, play.key) &&
        me.boost > (play.def.cost ?? 0),
    );
    mind.leverY = evasiveMove ? 0 : -1;
    if (evasiveMove) return perform(kit, me, evasiveMove);
    return me.boost < dashCost(me) ? NEUTRAL : dash(kit, me);
  }
  if (me.moveFrame < link || (me.hitsLanded < (now.hits ?? 1) && me.moveFrame < past))
    return NEUTRAL;
  const d = meleeOf(me)!;
  if (d.auto && me.meleeStage + 1 < d.stages.length) return NEUTRAL;
  if (kit.decides(`fumble ${me.meleeKey}.${me.meleeStage}.${foeWound.taken}`, kit.fumbles))
    return NEUTRAL;
  const followUp = continueCombo(kit, scene);
  if (followUp !== undefined) return followUp;
  if (
    me.boost < dashCost(me) * 1.2 ||
    !kit.decides(`leave combo ${w.frame - me.moveFrame}`, 0.4 + 0.6 * skill.avoidsWaste)
  )
    return NEUTRAL;
  mind.leverY = scene.distance < scene.preferredNear ? -1 : 0;
  return routeOpen(me, "jump") && kit.random() < kit.weights.combo.hopsAwayAfter
    ? hop(kit)
    : dash(kit, me);
}
