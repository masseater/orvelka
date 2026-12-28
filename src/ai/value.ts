import { clamp, len2 } from "#/math.ts";
import {
  BTN,
  burstOf,
  burstRouteOpen,
  ORDER,
  routeOpen,
  rushRate,
  spec,
  ST,
  steadiesAt,
  type Fighter,
} from "#/sim/index.ts";
import { arrival, formAfter, SYSTEM } from "#/tuning/index.ts";
import { MELEE_STARTS, type MeleeStart, type Play } from "./book.ts";
import type { Opening } from "./eye.ts";
import type { Kit, Weighted } from "./kit.ts";
import { emptinessRefilledBy, hasAmmo, isCharged, likingOf } from "./perform.ts";
import {
  framesToHit,
  isInPlay,
  leapLandsOn,
  placedDamage,
  powerRate,
  shoots,
  type Scene,
} from "./scene.ts";
import { boostReserve } from "./steps.ts";
import { catchesLandingOf, flightOf } from "./temper.ts";

export function leavesToMate(kit: Kit, { foe, mate }: Scene): boolean {
  return (
    mate?.cutting === foe.slot &&
    kit.decides(`leave to mate ${foe.slot}.${foe.since}`, kit.skill.playsForTeam)
  );
}

export function noticedOpening(kit: Kit, scene: Scene): Opening | null {
  const { foe, opening } = scene;
  if (!opening || leavesToMate(kit, scene)) return null;
  const { punishing } = kit.tacticWeights;
  const notices = opening.isLanding
    ? kit.decides(
        `catch landing ${flightOf(kit, foe)}`,
        catchesLandingOf(kit, foe) *
          punishing *
          (1 - foe.boostLeft * kit.weights.tempo.doubtsLandingWithBoostLeft),
      )
    : kit.decides(
        `notice opening ${foe.slot}.${foe.since}`,
        kit.skill.punishesOpenings * punishing,
      );
  return notices ? opening : null;
}

function fittingMode(me: Fighter, d: number): number {
  const [nearMain, farMain] = spec(me).actions.main;
  if (!nearMain?.use || !farMain?.use || me.modeLeft > 0) return me.mode;
  const middle =
    (nearMain.use.at[0] + nearMain.use.at[1] + farMain.use.at[0] + farMain.use.at[1]) / 4;
  return d > middle + 28 ? 1 : d < middle - 28 ? 0 : me.mode;
}

function baseValueOf(
  kit: Kit,
  scene: Scene,
  play: Play,
  open: Opening | null,
  linked: boolean,
): number {
  const { w, me } = scene;
  const { skill, mind } = kit;
  const W = kit.weights.shooting;
  const def = play.def;
  const weight = likingOf(kit, play);
  if (
    weight <= 0 ||
    def.evade ||
    scene.bearing > play.gunArc + W.gunArcMargin ||
    !hasAmmo(me, play) ||
    (scene.foeIsPulsing && (def.blow || def.dive || def.glide?.toward === "enemy"))
  )
    return 0;
  if (play.charged ? !isCharged(me, play.btn) : play.weapon === "main" && isCharged(me, BTN.shot))
    return 0;
  if (me.action && !linked && !routeOpen(me, play.key) && !burstRouteOpen(me, play.weapon))
    return 0;
  if (def.cost && me.boost < def.cost * 1.3) return 0;
  const inRange = scene.distance >= play.near && scene.distance <= play.far;
  const foeIsDown = scene.foe.untouchable === 1 || scene.foe.state === ST.down;
  const standsStill = def.move === "stop" && def.glide?.toward !== "lever";
  const placed = placedDamage(play, scene);
  if (
    (play.staysOut && scene.own.shotsOut.includes(play.id)) ||
    (play.onlyTriggersPlaced && !placed)
  )
    return 0;
  if (def.assist && !def.join && scene.own.assistOut) return 0;
  if (
    def.move === "stop" &&
    !play.fallCancels.length &&
    !me.grounded &&
    me.boost < boostReserve(kit, me) * W.boostToSpare &&
    kit.decides(`careful ${w.frame >> 5}`, skill.avoidsWaste)
  )
    return 0;
  if (play.aim === "cover" || play.aim === "aid") {
    if (
      !scene.mate ||
      !isInPlay(scene.mate) ||
      len2(scene.mate.x - me.x, scene.mate.z - me.z) > play.escortRange
    )
      return 0;
    if (play.aim === "cover") return scene.mateInTrouble ? weight * W.coverMate : 0;
    if (scene.underFire) return 0;
    if (def.tow)
      return scene.mate.state >= ST.stagger &&
        scene.mate.state <= ST.knock &&
        !scene.mate.yellowLock
        ? weight * 9 * skill.playsForTeam
        : 0;
    return scene.mate.boost < SYSTEM.boostMax * 0.45 && !scene.mate.grounded
      ? weight * 6 * skill.playsForTeam
      : 0;
  }
  const staysProtected = def.barrier !== undefined || play.staysOut || (linked && !me.meleeKey);
  const falling = play.fallCancels.length > 0 && !me.grounded;
  const exposure =
    standsStill && scene.watched && !staysProtected
      ? Math.max(
          0.05,
          1 -
            (open
              ? W.standingStillPenaltyAtOpening
              : falling
                ? W.standingStillPenaltyWhenFallCancels
                : W.standingStillPenalty) *
              skill.avoidsWaste *
              Math.max(0.6, play.doneAt / 30),
        )
      : 1;
  if (play.recallsPlaced && placed)
    return scene.underFire || foeIsDown || !scene.redLock
      ? 0
      : W.recallPlaced * powerRate(placed) * (open ? W.anyAtOpening : 1);
  if (play.aim === "power") {
    const ammoIsLow = emptinessRefilledBy(me, play.key) > W.refillsBelowAmmo;
    if (
      scene.underFire ||
      scene.distance < 40 ||
      (scene.watched && !ammoIsLow && kit.decides(`careful ${w.frame >> 5}`, skill.avoidsWaste))
    )
      return 0;
    if (def.mode?.toggle)
      return fittingMode(me, scene.distance) === me.mode && !ammoIsLow ? 0 : weight * 6;
    if (def.mode?.release && me.mode < def.mode.release - 1) return 0;
    if (def.mode && formAfter(def, me.mode) === me.mode) return 0;
    return scene.distance < scene.preferredFar * 2 ? weight * W.powerUp : 0;
  }
  if (play.aim === "flee") {
    if (def.mode?.toggle && fittingMode(me, scene.distance) !== me.mode) return weight * 4;
    return inRange &&
      (scene.foeIsClosing || scene.underFire) &&
      scene.distance < Math.max(30, scene.preferredNear) &&
      !def.mode?.toggle
      ? weight * W.escapeMove
      : 0;
  }
  if (play.wornAs === "fog")
    return scene.watchedFromAfar && !scene.underFire ? weight * W.smokescreen : 0;
  if (play.wornAs === "pool")
    return me.state === ST.morph && me.boost < SYSTEM.boostMax * W.poolBelowBoost ? weight : 0;
  if (play.tows) return scene.chased && !scene.underFire ? weight * W.decoy : 0;
  if (play.aim === "setup")
    return !scene.underFire &&
      (inRange || play.staysOut) &&
      (foeIsDown || !open) &&
      (scene.redLock || play.staysOut)
      ? weight *
          (foeIsDown ? W.placingWhileFoeIsDown : W.placing) *
          (scene.watched ? 1 - 0.6 * skill.avoidsWaste : 1)
      : 0;
  const shields = def.barrier !== undefined || def.counter !== undefined;
  if (play.aim === "ward" && shields && scene.underGunfire) return weight * W.shieldUnderFire;
  const greenShot =
    !scene.redLock &&
    play.weapon === "main" &&
    scene.distance >= play.near &&
    scene.distance <= play.far * W.greenLockReach;
  if (
    foeIsDown ||
    (!greenShot && (!inRange || !scene.redLock)) ||
    (scene.foeBehindCover && !play.passesOverWalls) ||
    leavesToMate(kit, scene)
  )
    return 0;
  if (
    standsStill &&
    scene.underFire &&
    !staysProtected &&
    !play.armoredUntilHit &&
    kit.decides(`stay mobile ${w.frame >> 5}`, skill.avoidsWaste)
  )
    return 0;
  if (
    def.dive &&
    !leapLandsOn(play, scene) &&
    kit.decides(`leap at mark ${w.frame >> 5}`, skill.avoidsWaste)
  )
    return 0;
  const isMeleeHit = def.blow !== undefined || def.assist?.[0]?.blow !== undefined;
  const armorHolds = scene.foe.armored && !isMeleeHit && !def.spawns?.[0]?.shot.unblockable;
  const whenStopped = (
    isMeleeHit ? scene.foe.counters : scene.foe.shielded && !play.passesOverWalls
  )
    ? W.intoShield
    : armorHolds
      ? play.weapon === "main"
        ? W.mainIntoArmor
        : W.intoShield
      : 1;
  const whenTurning =
    scene.bearing > SYSTEM.lock.sideArc && def.face === "arc"
      ? open
        ? 0.4
        : 0.3 * (1 - skill.avoidsWaste)
      : 1;
  const arrival = (framesToHit(play, scene) + 1) * scene.misreading;
  const stopsAiming = Math.min(arrival, (steadiesAt(def) + 1) * scene.misreading);
  const fitsOpening = open !== null && stopsAiming >= open.from && arrival <= open.to - 2;
  const power = powerRate(play.power);
  if (play.aim === "ward") {
    if (staysProtected && !shields) return scene.underGunfire ? weight * W.shieldUnderFire : 0;
    if (shields && !def.blow && !def.counter) return 0;
    return (
      whenStopped *
      (fitsOpening
        ? weight * W.wardOffAtOpening * power
        : scene.foeIsClosing || scene.foe.swinging || scene.distance < scene.preferredNear * 0.8
          ? weight * W.wardOff
          : 0)
    );
  }
  if (open)
    return fitsOpening
      ? weight *
          (play.aim === "punish" ? W.punisherAtOpening : W.anyAtOpening) *
          power *
          whenTurning *
          exposure *
          whenStopped
      : 0;
  if (play.aim === "enter")
    return def.dive
      ? weight * whenStopped * (W.diveIn + spec(me).character.style.melee)
      : scene.distance > scene.preferredFar * 0.75 || def.assist
        ? weight * whenStopped
        : 0;
  if (play.aim === "punish")
    return play.charged && mind.chargeKeptFor > W.keepsChargeFor * skill.avoidsWaste
      ? weight * exposure
      : 0;
  const whenLastRound =
    play.weapon === "main" &&
    def.ammo?.mode === "each" &&
    def.ammo.max >= 4 &&
    me.ammo[play.slot]! <= 1
      ? W.lastRound
      : 1;
  const preference = greenShot
    ? W.mainInGreenLock
    : play.weapon === "main"
      ? W.main
      : !play.charged && isCharged(me, BTN.shot)
        ? W.othersWhileCharged
        : 1;
  return (
    weight *
    preference *
    whenLastRound *
    whenTurning *
    exposure *
    whenStopped *
    (scene.foe.state === ST.dash ||
    scene.foe.state === ST.morph ||
    scene.opening?.isLanding === true
      ? 1 - W.dashingFoePenalty * skill.playsForTeam
      : 1)
  );
}

export function valueOf(
  kit: Kit,
  scene: Scene,
  play: Play,
  open: Opening | null,
  linked = false,
): number {
  const v = scene.mateInWay && shoots(play) ? 0 : baseValueOf(kit, scene, play, open, linked);
  if (v <= 0) return 0;
  const W = kit.weights.shooting;
  return (
    v *
    (placedDamage(play, scene) ? W.triggersPlaced : 1) *
    (!open && play.weapon === "main" && play.def.mode?.set === 0 ? W.mainThatEndsMode : 1)
  );
}

export function meleeChoices(kit: Kit, scene: Scene, open: Opening | null): Weighted<MeleeStart> {
  const { me } = scene;
  const { skill } = kit;
  const bag: Weighted<MeleeStart> = [];
  if (
    (scene.underFire && !scene.underGunfire) ||
    scene.foeIsPulsing ||
    scene.foe.untouchable ||
    scene.foe.state === ST.down ||
    leavesToMate(kit, scene) ||
    !scene.redLock ||
    scene.foeBehindCover ||
    Math.abs(scene.foe.y - me.y) > 24 ||
    isCharged(me, BTN.melee) ||
    (me.action && !routeOpen(me, "melee") && !burstRouteOpen(me, "melee"))
  )
    return bag;
  const W = kit.weights.melee;
  const order = scene.mate?.order ?? 0;
  const boldness =
    spec(me).character.style.melee *
    (order === ORDER.forward ? 1.5 : order === ORDER.back ? 0.3 : 1) *
    (me.burstLeft > 0 && me.burstType === 0 ? 1.8 : 1) *
    (0.7 + skill.aggression * 0.3) *
    (1 + emptinessRefilledBy(me, "melee") * W.moreToRefillAmmo);
  const dashing = me.state === ST.dash || me.state === ST.dashEnd;
  const flying = me.state === ST.morph;
  if (flying && scene.bearing > kit.weights.flying.meleeArc) return bag;
  for (const start of MELEE_STARTS[me.machine]!) {
    if (flying !== (start.key === "fly")) continue;
    if (dashing ? start.key === "n" || start.key === "f" : start.key === "d") continue;
    if (scene.underFire && !start.def.barrier) continue;
    const rate = rushRate(me);
    const { track, early, speed } = start.def;
    if (scene.distance > track * rate * (burstOf(me)?.chase ?? 1) * 0.92) continue;
    const due =
      arrival(start.def, scene.distance, rate, clamp(len2(me.vx, me.vz), early, speed)) *
      scene.misreading;
    const fitsOpening = open !== null && due <= open.to - 1 && due >= open.from;
    if (open && !fitsOpening) continue;
    bag.push([
      start,
      boldness *
        (fitsOpening
          ? W.atOpening
          : scene.watched
            ? scene.distance < 42
              ? W.watchedAtCloseRange
              : W.watched
            : W.unwatched) *
        (scene.foe.counters ? W.intoCounter : 1) *
        (scene.underFire ? W.throughGunfire : 1) *
        (start.power / 200),
    ]);
  }
  return bag;
}
