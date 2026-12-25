import { BTN, burstRouteOpen, dashCost, routeOpen, spec, type Fighter } from "#/sim/index.ts";
import { beamOf, SYSTEM } from "#/tuning/index.ts";
import { doFollowUp } from "./attack.ts";
import { beamLever, beamMisses } from "./beam.ts";
import { BOOK, PLAYS, type MeleeStart, type Play } from "./book.ts";
import { awaitsPress, chordIsSettled, padOf, type X } from "./buttons.ts";
import { continueCombo, forkFromAction } from "./chain.ts";
import { chooseDirection } from "./heading.ts";
import type { Kit, Weighted } from "./kit.ts";
import { chargeShotCuts, fireCharge, hasAmmo, isCharged, perform, startMelee } from "./perform.ts";
import { isBehindCover, type Scene } from "./scene.ts";
import { boostReserve, dash, doubleTapFrames, stepAside } from "./steps.ts";
import { meleeChoices, valueOf } from "./value.ts";

const hasMissed = ({ action, hitsLanded, moveFrame, grounded }: Fighter): boolean =>
  action?.blow !== undefined &&
  hitsLanded === 0 &&
  (action.dive
    ? grounded === 1 && moveFrame > action.dive.from + 1
    : moveFrame >= action.blow.start + action.blow.active);

export function endAction(kit: Kit, scene: Scene): number {
  const { w, me } = scene;
  const { skill, mind } = kit;
  const def = me.action!;
  const play = PLAYS.get(def.id);
  const beam = beamOf(def);
  const beamMissed = beam !== undefined && beamMisses(kit, scene, beam);
  const bend: X = beam?.shot.bend && me.moveFrame > beam.at ? beamLever(scene) : 0;
  const wait =
    def.counter && spec(me).counterShot
      ? scene.distance > kit.weights.dodge.counterKickBeyond
        ? padOf(0, 1)
        : padOf(mind.leverX || 1, 0)
      : padOf(bend, 0);
  if (!play || def.noDash || (def.loop && mind.autofireLeft > 0)) return wait;
  if (!chordIsSettled(me) || awaitsPress(me)) return wait;
  if (def.blow && me.hitsLanded > 0) {
    if (me.hitsLanded < (def.blow.hits ?? 1) && me.moveFrame < def.blow.start + def.blow.active)
      return wait;
    const more = continueCombo(kit, scene);
    if (more !== undefined) return more;
  }
  const fork = forkFromAction(kit, scene);
  if (fork !== undefined) return fork;
  if (mind.followUp && hasMissed(me)) mind.followUp = "";
  if (mind.followUp) return doFollowUp(kit, scene) ?? wait;
  if (def.dive && me.moveFrame <= def.dive.from + 1) return wait;
  if (
    def.dive &&
    me.grounded &&
    me.boost > SYSTEM.boost.step &&
    !scene.opening &&
    kit.decides(`step off leap ${w.frame - me.moveFrame}`, kit.weights.landing.stepsOffLeap)
  ) {
    mind.isLanding = true;
    mind.landingTrick = "fall";
    return stepAside(kit, me);
  }
  const open = scene.opening && !scene.opening.isLanding ? scene.opening : null;
  const chainsShots = burstRouteOpen(me, "main");
  const chainsMelee = burstRouteOpen(me, "melee");
  const lowBoost = me.boost < boostReserve(kit, me) && !me.grounded;
  const early =
    open || chainsShots || chainsMelee || lowBoost || isCharged(me, BTN.shot)
      ? 0
      : play.cancelsEarlyBy;
  if (
    me.moveFrame + doubleTapFrames(kit, me) <= play.doneAt - early + mind.pauseAfterFiring &&
    !beamMissed
  )
    return wait;
  if (
    def.dive &&
    me.grounded &&
    !scene.opening &&
    me.boost < SYSTEM.boostMax * kit.weights.landing.diverRestsUntilBoost
  )
    return wait;
  if (
    !kit.decides(
      `cancel ${w.frame - me.moveFrame}`,
      kit.weights.tempo.cancelsRecovery +
        (1 - kit.weights.tempo.cancelsRecovery) * skill.avoidsWaste,
    )
  )
    return wait;
  if (
    me.moveFrame <= play.doneAt + mind.pauseAfterFiring &&
    !beamMissed &&
    (open || chainsShots || chainsMelee || lowBoost)
  )
    return wait;
  if (
    isCharged(me, BTN.shot) &&
    chargeShotCuts(me) &&
    scene.redLock &&
    !scene.foe.untouchable &&
    !scene.mateInWay &&
    (scene.opening ||
      (spec(me).actions.chargeShot.total < 70 &&
        kit.decides(`release charge ${w.frame - me.moveFrame}`, 0.4)))
  )
    return fireCharge(kit, me);
  if (open || chainsShots || chainsMelee) {
    scene.foeBehindCover = isBehindCover(scene);
    const bag: Weighted<Play | MeleeStart> = chainsMelee ? meleeChoices(kit, scene, open) : [];
    if (open || chainsShots)
      for (const p of BOOK[me.machine]![me.mode]!) {
        const v = p.charged ? 0 : valueOf(kit, scene, p, open);
        if (v > 0) bag.push([p, v]);
      }
    const p =
      open ||
      kit.random() * kit.weights.tempo.hesitatesOverWeakChoices < bag.reduce((n, [, v]) => n + v, 0)
        ? kit.pickWeighted(bag)
        : undefined;
    if (p) return "id" in p ? perform(kit, me, p) : startMelee(kit, me, p);
  }
  if (lowBoost) {
    const fallCancel = play.fallCancels
      .map((id) => PLAYS.get(id)!)
      .find((p) => hasAmmo(me, p) && routeOpen(me, p.key));
    mind.isLanding = true;
    mind.landingTrick = "fall";
    return fallCancel && !isCharged(me, BTN.shot) ? perform(kit, me, fallCancel) : wait;
  }
  if (me.boost < dashCost(me) * 1.1) return wait;
  chooseDirection(kit, scene);
  return dash(kit, me);
}
