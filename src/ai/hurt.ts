import { len2 } from "#/math.ts";
import { BTN, NEUTRAL, rouseIn, ST, type Pad } from "#/sim/index.ts";
import { BURSTS } from "#/tuning/index.ts";
import { padOf } from "./buttons.ts";
import type { Kit } from "./kit.ts";
import { framesFromSpan } from "./notice.ts";
import type { Moment } from "./scene.ts";

function recoveryLever(kit: Kit, now: Moment, key: string): [Pad["x"], Pad["y"]] {
  const { me, seen } = now;
  const W = kit.weights.downed;
  if (kit.decides(`${key} in place`, W.recoversInPlace)) return [0, 0];
  const side = kit.decides(`${key} side`, 0.5) ? 1 : -1;
  return [
    side,
    seen.foes.some((foe) => !foe.untouchable && len2(foe.x - me.x, foe.z - me.z) < W.foeWithin)
      ? -1
      : 0,
  ];
}

export function actWhileHurt(kit: Kit, now: Moment): number {
  const { w, me, seen } = now;
  const { skill, mind } = kit;
  const W = kit.weights.downed;
  kit.dropPlans();
  mind.tacticLeft = 0;
  mind.panic = Math.min(1, mind.panic + kit.weights.panic.risesPerHurtFrame);
  if (me.state === ST.down) {
    if (mind.liesFor === 0) mind.liesFor = W.liesFor + Math.floor(kit.random() * W.liesForSpread);
    return me.stateFrame < mind.liesFor
      ? NEUTRAL
      : padOf(...recoveryLever(kit, now, `lying ${w.frame - me.stateFrame}`), BTN.jump);
  }
  if (me.state === ST.getUp) return NEUTRAL;
  const key = `hurt ${w.frame - me.stateFrame}`;
  if (
    me.burstLeft === 0 &&
    seen.own.burstGauge >= BURSTS[me.burstType]!.escapeAt &&
    me.stateFrame ===
      Math.round(framesFromSpan(skill.noticesAfter, kit.rollOf(`burst out ${key}`))) &&
    kit.random() <
      skill.punishesOpenings *
        (me.hp < me.hpMax * W.weakBelowHp ? W.burstsOutWhenWeak : W.burstsOut)
  )
    return padOf(0, 0, BTN.burst);
  if (
    rouseIn(me) === 0 &&
    kit.decides(key, W.recovers * (1 + skill.avoidsWaste)) &&
    kit.random() < W.recoversEachFrame
  )
    return padOf(...recoveryLever(kit, now, key), BTN.jump);
  return NEUTRAL;
}
