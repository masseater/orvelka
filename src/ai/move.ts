import { BTN, spec, ST } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { keepsShining } from "./beam.ts";
import { PLAYS } from "./book.ts";
import { chordIsSettled, leverPad, repeat } from "./buttons.ts";
import { takeOff, wantsToFly } from "./flight.ts";
import { chooseDirection } from "./heading.ts";
import type { Kit } from "./kit.ts";
import { fall, isSafeToLand, land } from "./landing.ts";
import type { Scene } from "./scene.ts";
import {
  boostReserve,
  coast,
  dash,
  doubleTapFrames,
  hop,
  hopOutOfStep,
  stepAside,
} from "./steps.ts";

function leaveGround(kit: Kit, scene: Scene): number {
  const { me } = scene;
  const { wavers } = kit.skill;
  const { mind } = kit;
  const W = kit.weights.moving;
  mind.isLanding = false;
  mind.landingTrick = "";
  if (mind.idleFor === 0 && kit.random() < 0.05 + wavers * 0.75)
    mind.idleFor = Math.floor(6 + wavers * 60 * kit.random());
  if (mind.idleFor > 0) return leverPad(kit);
  mind.dashesLeft = W.dashesPerFlight + Math.floor(kit.random() * W.dashesPerFlightSpread);
  chooseDirection(kit, scene);
  if (wantsToFly(kit, scene)) return takeOff(kit, scene);
  if (kit.random() < W.stepOffLanding) return stepAside(kit, me);
  if (kit.random() >= spec(me).character.style.high) return dash(kit, me);
  mind.plannedPads = [
    ...repeat(me.input.btn & BTN.jump ? 1 : 0, leverPad(kit)),
    ...repeat(12 + Math.floor(kit.random() * 16), leverPad(kit, BTN.jump)),
  ];
  return mind.plannedPads.shift()!;
}

export function move(kit: Kit, scene: Scene): number {
  const { me } = scene;
  const { mind } = kit;
  const W = kit.weights.moving;
  if (
    me.state === ST.ground ||
    (me.state === ST.land && me.stateLength - me.stateFrame <= W.pressBeforeLandingEnds)
  )
    return leaveGround(kit, scene);
  if (
    me.state === ST.step &&
    me.stateFrame >= mind.cutStepAt &&
    chordIsSettled(me) &&
    me.boost > 0
  ) {
    const landing = mind.isLanding || me.boost < boostReserve(kit, me);
    if (!landing || !me.grounded)
      return landing || kit.random() < W.hopOutOfStep
        ? hopOutOfStep(kit, me, landing)
        : dash(kit, me);
  }
  if (![ST.dash, ST.rise, ST.fall, ST.dashEnd, ST.stepEnd, ST.slide].some((st) => st === me.state))
    return leverPad(kit);
  if (!mind.isLanding) {
    const outOfBoost = me.boost < boostReserve(kit, me);
    const canLandSafely =
      me.boost < SYSTEM.boostMax * W.landsWhenSafeBelowBoost * kit.tacticWeights.landingEarly &&
      isSafeToLand(kit, scene);
    const flewEnough =
      mind.dashesLeft <= 0 && !scene.underFire && (me.state !== ST.dash || mind.headingLeft <= 1);
    mind.isLanding = outOfBoost || canLandSafely || flewEnough;
  }
  if (mind.isLanding) return land(kit, scene);
  if (me.action?.loop && mind.autofireLeft > 0) return leverPad(kit);
  const shot = me.action && PLAYS.get(me.action.id);
  if (
    shot?.cancelsEarlyBy &&
    me.moveFrame + doubleTapFrames(kit, me) <= shot.doneAt - shot.cancelsEarlyBy
  )
    return leverPad(kit);
  if (keepsShining(kit, scene)) return leverPad(kit);
  if (me.state === ST.dash) {
    if (--mind.headingLeft > 0) return leverPad(kit);
    chooseDirection(kit, scene);
    if (wantsToFly(kit, scene)) return takeOff(kit, scene);
    if (me.stateFrame < SYSTEM.move.dashMin) return dash(kit, me);
    const way = kit.pickWeighted([
      ["dashAgain", W.dashAgain],
      ["hop", spec(me).character.style.hop * W.hopOutOfDash * kit.tacticWeights.drifting],
      ["coast", W.coastOutOfDash * kit.tacticWeights.drifting],
      ["step", W.stepOutOfDash],
    ]);
    return way === "hop"
      ? hop(kit)
      : way === "coast"
        ? coast(kit)
        : way === "step"
          ? stepAside(kit, me)
          : dash(kit, me);
  }
  if (mind.driftLeft > 0) {
    mind.driftLeft--;
    return fall(kit, scene);
  }
  chooseDirection(kit, scene);
  return wantsToFly(kit, scene)
    ? takeOff(kit, scene)
    : kit.random() < W.stepAfterDrift * kit.tacticWeights.drifting
      ? stepAside(kit, me)
      : dash(kit, me);
}
