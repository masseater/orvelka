import { BTN, firesAt, limp, spec, ST } from "#/sim/index.ts";
import { BURSTS, isMelee, SYSTEM } from "#/tuning/index.ts";
import { PLAYS } from "./book.ts";
import { padOf } from "./buttons.ts";
import { comboTime, superStroke } from "./chain.ts";
import { afterHits } from "./combo.ts";
import type { Kit } from "./kit.ts";
import type { Scene } from "./scene.ts";
import { leavesToMate } from "./value.ts";

function superPaysOff(kit: Kit, scene: Scene): boolean {
  const { me } = scene;
  const { distance, foe, opening } = scene;
  const last = spec(me).actions.super;
  const play = PLAYS.get(last.id);
  if (
    leavesToMate(kit, scene) ||
    distance < (play?.near ?? 0) ||
    distance > (isMelee(last) ? last.track : play!.far)
  )
    return false;
  const stroke = superStroke(scene);
  const due = stroke.blows[0]!.at;
  const isCaught = limp(foe)
    ? isMelee(last) || due <= firesAt(last) + SYSTEM.react.superHold
    : opening !== null && due <= opening.to + 6;
  if (!isCaught && (play?.aim !== "setup" || scene.underFire)) return false;
  const odds = opening?.isLanding
    ? 1 - foe.boostLeft * kit.weights.tempo.doubtsLandingWithBoostLeft
    : 1;
  return (
    afterHits(stroke, foe.wound, comboTime(kit, scene)).gain * odds >= kit.weights.burst.superWorth
  );
}

export function burstOrSuper(kit: Kit, scene: Scene): number | undefined {
  const { me } = scene;
  const { skill, mind } = kit;
  if (
    me.state === ST.act ||
    me.state === ST.land ||
    me.state === ST.morph ||
    !scene.redLock ||
    scene.foe.untouchable
  )
    return undefined;
  if (me.burstLeft > 0) {
    if (me.superUsed) return undefined;
    return superPaysOff(kit, scene) &&
      kit.decides(`super ${me.burstLeft >> 6}`, skill.punishesOpenings)
      ? padOf(0, 0, BTN.burst)
      : undefined;
  }
  if (scene.own.burstGauge < 50 || mind.burstRetryIn > 0) return undefined;
  const W = kit.weights.burst;
  const isWeak = me.hp < me.hpMax * W.lowBelowHp;
  const isLastLife = scene.own.gauge <= spec(me).cost;
  const savesForEscape = BURSTS[me.burstType]!.escapeAt < 100 && !(isWeak && isLastLife);
  const chance =
    scene.own.burstGauge >= 100
      ? isWeak
        ? 1
        : W.eachFrameWhenFull
      : savesForEscape || (!isWeak && me.boost > SYSTEM.boostMax * W.halfOnlyBelowBoost)
        ? 0
        : W.eachFrameWhenHalf * skill.avoidsWaste;
  if (kit.random() >= chance) return undefined;
  mind.burstRetryIn = 40;
  return padOf(0, 0, BTN.burst);
}
