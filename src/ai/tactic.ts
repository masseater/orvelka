import { len2 } from "#/math.ts";
import { BTN, ORDER, spec, ST } from "#/sim/index.ts";
import { MACHINES, SYSTEM } from "#/tuning/index.ts";
import { leverPad, repeat } from "./buttons.ts";
import { bestShareOfHits, hpUntilGaugeIsGone, openingOf, type Foe, type Life } from "./eye.ts";
import type { Kit, Tactic, Tide } from "./kit.ts";
import { isInPlay, type Moment } from "./scene.ts";

const tideOf = ({ seen: { own } }: Moment, foe: Foe): Tide =>
  own.stands === foe.stands ? "evenStand" : foe.stands ? "foeStand" : "myStand";

export function tideTurned(kit: Kit, now: Moment, foe: Foe): boolean {
  const was = kit.mind.tide;
  kit.mind.tide = tideOf(now, foe);
  return kit.mind.tide !== was;
}

export function chooseTactic(kit: Kit, now: Moment, foe: Foe, mateInTrouble: boolean): void {
  const { me, seen } = now;
  const { skill, mind, tideWeights } = kit;
  const { temper } = mind;
  const W = kit.weights.tactic;
  const order = seen.mate?.order ?? 0;
  const boostLead = (me.boost / SYSTEM.boostMax - foe.boostLeft) * skill.avoidsWaste;
  const whenWeak = me.hp < me.hpMax * W.weakBelowHp ? 1 + skill.playsForTeam : 1;
  const whenCrowded =
    seen.foes.filter((f) => f.target === me.slot && !f.untouchable).length > 1
      ? 1 + W.fallBackWhenDoubleTeamed
      : 1;
  const boldness =
    (order === ORDER.forward ? 2 : order === ORDER.back ? 0.3 : 1) * (0.4 + 0.6 * skill.aggression);
  mind.tactic =
    kit.pickWeighted<Tactic>([
      ["tradeShots", W.tradeShots],
      [
        "waitForOpening",
        foe.untouchable
          ? 0
          : W.waitForOpening *
            tideWeights.waitForOpening *
            temper.patience *
            (1 + Math.max(0, boostLead) * W.perBoostLead),
      ],
      [
        "closeIn",
        foe.untouchable
          ? 0
          : (W.closeIn + spec(me).character.style.melee * W.closeInWithMeleeStyle) *
            boldness *
            temper.boldness *
            tideWeights.closeIn *
            (1 + Math.max(0, boostLead) * W.perBoostLead) *
            (me.burstLeft > 0 ? W.closeInDuringBurst : 1),
      ],
      [
        "fallBack",
        W.fallBack *
          tideWeights.fallBack *
          (2 - temper.boldness) *
          whenWeak *
          whenCrowded *
          (1 + Math.max(0, -boostLead) * W.fallBackPerBoostDeficit) *
          (me.burstLeft > 0 ? 0 : 1),
      ],
      ["helpMate", mateInTrouble ? W.helpMate * skill.playsForTeam : 0],
    ]) ?? "tradeShots";
  mind.tacticLeft = W.lasts + Math.floor(kit.random() * W.lastsSpread);
}

const lifeOf = (machine: number, hp: number): Life => ({
  cost: MACHINES[machine]!.cost,
  full: MACHINES[machine]!.hp,
  hp,
});

export function chooseTarget(kit: Kit, now: Moment): number | undefined {
  const { w, me, seen } = now;
  const { mind, skill } = kit;
  if (mind.looksAroundIn > 0) return undefined;
  const W = kit.weights.targeting;
  const { mate } = seen;
  mind.looksAroundIn = W.looksAroundEvery + Math.floor(kit.random() * W.looksAroundEverySpread);
  if (mate && isInPlay(mate)) {
    const [a, b] = me.slot < mate.slot ? [me, mate] : [mate, me];
    const { leastShareOfHits } = kit.weights.spacing;
    const { share } = bestShareOfHits(
      seen.own.gauge,
      lifeOf(a.machine, a.hp),
      lifeOf(b.machine, b.hp),
      [0.5, leastShareOfHits, 1 - leastShareOfHits],
    );
    mind.shareOfHits = a === me ? share : 1 - share;
  }
  if (seen.foes.length < 2) return undefined;
  const current = seen.foes.find((foe) => foe.slot === me.target);
  const other = seen.foes.find((foe) => foe.slot !== me.target);
  const isGone = (foe: Foe): boolean => foe.state === ST.dead || foe.state === ST.enter;
  if (!current || !other || isGone(other)) return undefined;
  const life = (foe: Foe): Life => lifeOf(foe.machine, foe.hp);
  const savedByCurrent = isGone(current)
    ? 0
    : (hpUntilGaugeIsGone(seen.foeGauge, life(other), life(current)) -
        hpUntilGaugeIsGone(seen.foeGauge, life(current), life(other))) *
      W.perHpSavedToWin;
  const value = (foe: Foe): number => {
    if (isGone(foe)) return -99;
    const distance = len2(foe.x - me.x, foe.z - me.z);
    let score = -distance / W.unitsPerPoint;
    if (foe.untouchable || foe.state === ST.down) score -= W.untouchablePenalty;
    else if (distance < spec(me).lock) {
      if (!foe.hidden) score += W.inRedLock;
      if (openingOf(w, foe, me.slot)) score += W.hasOpening * skill.punishesOpenings;
      if (foe.armored) score -= W.armoredPenalty * (1 - spec(me).character.style.melee);
    }
    if (foe.target === me.slot) score += W.aimsAtMe;
    if (foe.swinging && distance < 90) score += W.swinging;
    if (mate && isInPlay(mate)) {
      if (foe.slot === mate.cutting) score -= W.beingCutByMatePenalty * skill.playsForTeam;
      if (foe.slot === mate.target)
        score += mate.order === ORDER.focus ? 9 : W.mateAimsToo * skill.playsForTeam;
      if (
        mate.state >= ST.stagger &&
        mate.state <= ST.knock &&
        len2(foe.x - mate.x, foe.z - mate.z) < 50
      )
        score += W.attacksMate * skill.playsForTeam;
    }
    return score + (foe === current ? savedByCurrent : -savedByCurrent) * skill.playsForTeam;
  };
  if (value(other) <= value(current) + W.staysOnCurrent) return undefined;
  mind.tacticLeft = 0;
  mind.plannedPads = repeat(kit.pressFrames(), leverPad(kit, BTN.search));
  return mind.plannedPads.shift()!;
}
