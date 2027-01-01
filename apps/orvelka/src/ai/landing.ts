import { len2 } from "#/math.ts";
import { BTN, NEUTRAL, spec, ST } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { BOOK, PLAYS, type Play } from "./book.ts";
import { chordIsSettled, leverPad, padOf } from "./buttons.ts";
import { isUnderFire, type Foe } from "./eye.ts";
import { chooseDirection } from "./heading.ts";
import type { Kit, Weighted } from "./kit.ts";
import { hasAmmo, isCharged, perform } from "./perform.ts";
import { ownPoolIsOut, placedDamage, shoots, type Moment, type Scene } from "./scene.ts";
import { hop, planStep } from "./steps.ts";

export function isSafeToLand(kit: Kit, now: Moment): boolean {
  const { me, seen } = now;
  const idle = kit.weights.landing.foeBusyForAtLeast;
  const harmless = (foe: Foe): boolean =>
    foe.untouchable > 0 ||
    foe.state === ST.down ||
    foe.state === ST.knock ||
    (foe.busyFor > idle && (foe.state === ST.land || (foe.state === ST.act && !foe.swinging))) ||
    (foe.target !== me.slot && !foe.swinging && len2(foe.x - me.x, foe.z - me.z) > 70);
  return (
    kit.skill.avoidsWaste > 0.6 &&
    seen.foes.every(harmless) &&
    !isUnderFire(seen, me.slot, me.x, me.z)
  );
}

export function fall(kit: Kit, now: Moment): number {
  const { w, me } = now;
  return kit.decides(
    `fall straight ${w.frame - me.stateFrame}`,
    kit.weights.moving.fallsWithoutLever,
  )
    ? NEUTRAL
    : padOf(kit.mind.leverX, 0);
}

function keepsSkimming(kit: Kit, scene: Scene): boolean {
  const { me } = scene;
  if (ownPoolIsOut(scene)) return isSafeToLand(kit, scene);
  return (
    scene.underFire ||
    (scene.watched && (me.boost <= 0 || scene.distance < kit.weights.landing.keepsSkimmingWithin))
  );
}

function shootsWhileFalling(scene: Scene, play: Play): boolean {
  const { me } = scene;
  const { def, aim, near, far, fallCancels, charged } = play;
  if (def.move !== "stop" || charged || aim === "cover" || aim === "aid" || def.mode?.toggle)
    return false;
  if (
    (scene.mateInWay && shoots(play)) ||
    (play.onlyTriggersPlaced && !placedDamage(play, scene)) ||
    scene.distance < near * 0.6 ||
    scene.distance > far * 1.15 ||
    (def.face === "keep" && scene.bearing > SYSTEM.lock.sideArc)
  )
    return false;
  return (
    hasAmmo(me, play) &&
    !(def.assist && scene.own.assistOut) &&
    (def.cost ?? 0) * 1.1 <= me.boost &&
    fallCancels.some((id) => hasAmmo(me, PLAYS.get(id)!))
  );
}

function chooseLandingTrick(kit: Kit, scene: Scene): string {
  const { me } = scene;
  const { avoidsWaste } = kit.skill;
  const W = kit.weights.landing;
  const { skip, crawler, character } = spec(me);
  const book = BOOK[me.machine]![me.mode]!;
  const crawling = crawler && me.grounded === 1;
  const bag: Weighted<string> = [["fall", W.justFalls + W.justFallsPerWaste * (1 - avoidsWaste)]];
  if (!crawling && !scene.foe.untouchable && scene.redLock) {
    if (!isCharged(me, BTN.shot))
      for (const play of book)
        if (shootsWhileFalling(scene, play)) bag.push([play.id, W.shootsThenFalls * avoidsWaste]);
  }
  const leap = book.find(
    ({ def, framesToFire }) =>
      def.dive &&
      me.boost > (def.cost ?? 0) + framesToFire * SYSTEM.boost.stopActionDrain + SYSTEM.boost.step,
  );
  if (leap && !crawling && !scene.foeIsPulsing && scene.redLock)
    bag.push([leap.id, W.leapsFirst * avoidsWaste]);
  const pool = skip && book.find((play) => play.wornAs === "pool");
  if (pool && !ownPoolIsOut(scene) && !me.grounded && scene.watched && hasAmmo(me, pool))
    bag.push([pool.id, W.pool * avoidsWaste]);
  if (me.boost > SYSTEM.boost.step * 1.2) bag.push(["step", W.stepsFirst * avoidsWaste]);
  if (me.state === ST.dash && me.boost > 900)
    bag.push(["hop", character.style.hop * W.hopsFirst * avoidsWaste]);
  return kit.pickWeighted(bag) ?? "fall";
}

export function land(kit: Kit, scene: Scene): number {
  const { me } = scene;
  const { mind } = kit;
  const { skip } = spec(me);
  if (skip && me.skipsLeft !== mind.skipsSeen) {
    mind.skipsSeen = me.skipsLeft;
    mind.landingTrick = "";
    chooseDirection(kit, scene);
  }
  if (skip && scene.underFire && chordIsSettled(me) && !me.action) {
    const play = BOOK[me.machine]![me.mode]!.find(
      (p) => p.aim === "flee" && !p.def.cost && hasAmmo(me, p),
    );
    if (play) return perform(kit, me, play);
  }
  if (!mind.landingTrick) mind.landingTrick = chooseLandingTrick(kit, scene);
  if (mind.landingTrick === "step") {
    mind.landingTrick = "fall";
    mind.plannedPads = planStep(kit, me, mind.leverX || 1, 0);
    return mind.plannedPads.shift()!;
  }
  if (mind.landingTrick === "hop" && me.state === ST.dash) {
    if (me.stateFrame < SYSTEM.move.dashMin) return leverPad(kit);
    mind.landingTrick = "fall";
    return hop(kit);
  }
  const play = PLAYS.get(mind.landingTrick);
  if (play && chordIsSettled(me) && !me.action) {
    mind.landingTrick = "fall";
    mind.followUp = play.fallCancels.find((id) => hasAmmo(me, PLAYS.get(id)!)) ?? "";
    return perform(kit, me, play);
  }
  if (skip) return keepsSkimming(kit, scene) ? leverPad(kit) : NEUTRAL;
  return me.state === ST.dash ? NEUTRAL : fall(kit, scene);
}
