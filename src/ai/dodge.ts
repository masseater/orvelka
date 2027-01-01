import { atan2, len2, len3, wrap } from "#/math.ts";
import {
  aimedAt,
  barrierOf,
  braced,
  dashCost,
  fixed,
  legsOf,
  NEUTRAL,
  routeOpen,
  spec,
  ST,
  type Fighter,
} from "#/sim/index.ts";
import { BURSTS, SYSTEM } from "#/tuning/index.ts";
import { axesToward, DIRECTIONS, type Axes } from "./axes.ts";
import { BOOK, PLAYS, type Play } from "./book.ts";
import { chordIsSettled, EXACT_LEVER, padOf, repeat, type X, type Y } from "./buttons.ts";
import { closestPass, type Threat } from "./eye.ts";
import { safetyOf, sideAwayFrom, stepAcross } from "./heading.ts";
import type { Kit } from "./kit.ts";
import { misjudgment } from "./notice.ts";
import { emptinessRefilledBy, hasAmmo, perform } from "./perform.ts";
import type { Moment } from "./scene.ts";
import { dash, planStep } from "./steps.ts";

interface Footing {
  axes: Axes;
  free: boolean;
  locked: boolean;
}

type Answer = number[] | "cannotMove" | undefined;
export const attackKey = ({ by, source, since }: Threat): string => `${by}.${source}.${since}`;
const isInFront = (
  me: Fighter,
  { forwardX, forwardZ }: Axes,
  { x, z }: Threat,
  cos: number,
): boolean => (x - me.x) * forwardX + (z - me.z) * forwardZ > len2(x - me.x, z - me.z) * cos;
const isStoppedByBarrier = (f: Fighter, yaw: number, x: number, z: number, at: number): boolean => {
  const b = f.meleeKey ? barrierOf(f) : f.action?.barrier;
  return (
    b !== undefined &&
    (f.meleeKey !== "" || (f.moveFrame + at >= b.from && f.moveFrame + at <= b.to)) &&
    (b.around === true || Math.abs(wrap(atan2(x - f.x, z - f.z) - yaw)) < SYSTEM.react.barrierArc)
  );
};

export function tooLateFor(kit: Kit, threat: Threat): number {
  return threat.kind === "beam"
    ? 0
    : kit.weights.dodge.tooLateWithin + 2 * kit.skill.holdsButtonFor[0];
}

function guards(kit: Kit, me: Fighter, key: string, weight: number): boolean {
  return (
    me.guardCooldown === 0 &&
    kit.decides(
      `guard ${key}`,
      kit.skill.guards *
        weight *
        (1 + emptinessRefilledBy(me, "block") * kit.weights.dodge.moreToRefillAmmo),
    )
  );
}

function planGuard(kit: Kit, frames: number): number[] {
  return [
    ...repeat(kit.pressFrames(), padOf(0, -1) | EXACT_LEVER),
    ...repeat(Math.max(8, Math.round(frames)), padOf(0, 1) | EXACT_LEVER),
  ];
}

function dashAcross(kit: Kit, now: Moment, threat: Threat, key: string): number[] {
  const { me } = now;
  [kit.mind.leverX, kit.mind.leverY] = stepAcross(kit, now, threat, key, DIRECTIONS);
  const first = dash(kit, me);
  return [first, ...kit.mind.plannedPads];
}

function dashOutOfAction(
  kit: Kit,
  now: Moment,
  threat: Threat,
  key: string,
  chance: number,
): Answer {
  const { me } = now;
  return me.boost > dashCost(me) && kit.decides(`dash out ${key}`, chance)
    ? dashAcross(kit, now, threat, key)
    : "cannotMove";
}

function dashOutOfPulse(
  kit: Kit,
  now: Moment,
  axes: Axes,
  threat: Threat,
  inside: number,
): number[] {
  const { me } = now;
  const { mind } = kit;
  const far = 46;
  let best = -1e9;
  for (const [x, y] of DIRECTIONS) {
    const l = len2(x, y);
    const nx = me.x + ((axes.forwardX * y + axes.rightX * x) / l) * far;
    const nz = me.z + ((axes.forwardZ * y + axes.rightZ * x) / l) * far;
    const v =
      len2(nx - threat.x, nz - threat.z) / kit.weights.heading.unitsPerPointTooNear +
      safetyOf(kit, now, nx, nz);
    if (v <= best) continue;
    best = v;
    [mind.leverX, mind.leverY] = [x, y];
  }
  const first = dash(kit, me);
  mind.headingLeft = Math.ceil(inside / legsOf(spec(me), me.mode).cruise) + kit.pressFrames();
  return [first, ...mind.plannedPads];
}

function steerOffMine(kit: Kit, now: Moment, mine: Threat): undefined {
  const { me } = now;
  const [dx, dz] = [mine.x - me.x, mine.z - me.z];
  if (len2(dx, dz) >= kit.weights.dodge.mineWithin || !kit.decides(`mine ${mine.id}`, kit.dodges))
    return;
  kit.mind.leverX = sideAwayFrom(kit, now, dx, dz);
  kit.mind.leverY = -1;
}

function leavePulse(kit: Kit, now: Moment, pulse: Threat, { axes }: Footing): Answer {
  const { me } = now;
  const [dx, dz] = [me.x - pulse.x, me.z - pulse.z];
  const inside =
    pulse.radius +
    kit.weights.dodge.pulseMargin -
    len3(dx, me.y + SYSTEM.body.center - pulse.y, dz);
  const leaving =
    me.state === ST.dash && dx * me.vx + dz * me.vz > 0.7 * len2(dx, dz) * len2(me.vx, me.vz);
  return inside > 0 &&
    pulse.endsIn > 0 &&
    !leaving &&
    me.boost > dashCost(me) &&
    kit.decides(`dodge ${attackKey(pulse)}`, kit.dodges)
    ? dashOutOfPulse(kit, now, axes, pulse, inside)
    : undefined;
}

function dodgeTurret(kit: Kit, now: Moment, turret: Threat, { locked }: Footing): Answer {
  const { me } = now;
  const { skill } = kit;
  const W = kit.weights.dodge;
  const key = `${attackKey(turret)}.${Math.round(turret.endsIn - turret.hitsIn)}`;
  const tooFast = len2(me.vx, me.vz) > W.tooFastForTurret;
  if (
    turret.endsIn <= 0 ||
    turret.hitsIn > W.stepBeforeTurret ||
    turret.hitsIn < -2 ||
    len2(turret.x - me.x, turret.z - me.z) > turret.radius ||
    tooFast ||
    !kit.decides(`dodge ${key}`, kit.dodges)
  )
    return undefined;
  if (locked) return dashOutOfAction(kit, now, turret, key, skill.avoidsWaste * W.dashesOutOfShot);
  return me.boost < SYSTEM.boost.step && !me.grounded
    ? undefined
    : planStep(kit, me, ...stepAcross(kit, now, turret, key));
}

function answerMelee(
  kit: Kit,
  now: Moment,
  melee: Threat,
  { axes, free, locked }: Footing,
): Answer {
  const { me } = now;
  const { skill } = kit;
  const W = kit.weights.dodge;
  const wardingOff =
    me.state === ST.act &&
    me.action !== null &&
    PLAYS.get(me.action.id)?.aim === "ward" &&
    me.moveFrame <= PLAYS.get(me.action.id)!.doneAt;
  if (braced(me) || wardingOff) return undefined;
  const key = `${melee.id}.${melee.since}`;
  const distance = len3(melee.x - me.x, melee.y - me.y, melee.z - me.z);
  if (
    distance > W.meleeWithin ||
    melee.endsIn < 0 ||
    !kit.decides(`dodge melee ${key}`, W.dodgesMelee + kit.dodges * W.dodgesMeleePerSkill)
  )
    return undefined;
  const speed = Math.max(1.5, len3(melee.vx, melee.vy, melee.vz));
  if (distance - speed * Math.max(0, melee.hitsIn) > melee.radius + W.meleeReachMargin)
    return undefined;
  const inFront = isInFront(me, axes, melee, W.inFrontCos);
  if (free) {
    const leap = BOOK[me.machine]![me.mode]!.find(
      ({ def }) => def.dive && me.boost > (def.cost ?? 0) * 1.1,
    );
    if (
      leap &&
      melee.by === aimedAt(me) &&
      melee.hitsIn >= W.leapsNoLaterThan &&
      chordIsSettled(me) &&
      kit.decides(`leap over ${key}`, W.leapsOverMelee * skill.avoidsWaste)
    )
      return [perform(kit, me, leap), ...kit.mind.plannedPads];
    const beatsIt = ({ def, aim, near, far, armoredUntilHit, framesToFire }: Play): boolean =>
      def.counter
        ? melee.hitsIn <= def.counter.to - 10
        : aim === "ward" &&
          near < 20 &&
          (armoredUntilHit || melee.hitsIn >= framesToFire) &&
          distance - speed * framesToFire <= far * 0.8;
    const counter = BOOK[me.machine]![me.mode]!.find(
      (play) =>
        !play.charged &&
        !play.def.evade &&
        (inFront || play.hitsAllAround) &&
        hasAmmo(me, play) &&
        beatsIt(play),
    );
    if (
      counter &&
      kit.decides(`counter ${key}`, W.countersMelee + skill.guards * W.countersMeleePerGuard)
    )
      return [perform(kit, me, counter), ...kit.mind.plannedPads];
  }
  if (
    melee.hitsIn >
    W.stepBeforeMelee + misjudgment(kit.rollOf(`brace ${key}`)) * W.stepBeforeMeleeSpread
  )
    return undefined;
  if (free && inFront && melee.hitsIn <= W.guardBeforeMelee && guards(kit, me, key, W.guardsMelee))
    return planGuard(kit, melee.hitsIn + 10);
  if (locked) return dashOutOfAction(kit, now, melee, key, skill.avoidsWaste * W.dashesOutOfMelee);
  return melee.by !== aimedAt(me) || kit.decides(`sidestep ${key}`, W.sidestepsMelee)
    ? planStep(kit, me, ...stepAcross(kit, now, melee, key))
    : planStep(kit, me, 0, -1);
}

function stepMaybeTwice(kit: Kit, me: Fighter, side: X, back: Y): number[] {
  const once = planStep(kit, me, side, back);
  const H = kit.weights.habit;
  const again = H.stepsAgain + kit.mind.pressure * H.stepsAgainUnderPressure;
  return me.boost > 2 * SYSTEM.boost.step && kit.random() < again
    ? [...once, ...repeat(H.restsBeforeSteppingAgain, NEUTRAL), ...planStep(kit, me, side, back)]
    : once;
}

function stepThenDash(kit: Kit, now: Moment, shot: Threat, key: string): number[] {
  const once = planStep(kit, now.me, ...stepAcross(kit, now, shot, key), kit.pressFrames());
  return [...once, ...dashAcross(kit, now, shot, key)];
}

function dodgeShot(kit: Kit, now: Moment, shot: Threat, { axes, free, locked }: Footing): Answer {
  const { me, seen } = now;
  const { skill, mind } = kit;
  const W = kit.weights.dodge;
  const key = attackKey(shot);
  const pass = closestPass(shot, me);
  const early = kit.rollOf(`early ${key}`);
  const beam = shot.kind === "beam";
  const stepsBefore = beam
    ? W.stepBeforeBeam + early * W.stepBeforeBeamSpread
    : W.stepBeforeShot + early * early * W.stepBeforeShotSpread;
  if (pass.at < tooLateFor(kit, shot) || pass.at > stepsBefore) return undefined;
  const looksHarmless =
    pass.off + kit.misreads(`passes by ${key}`) * W.misjudgesPassBy >
    (beam ? W.beamPassesWithin : W.shotPassesWithin);
  if (
    looksHarmless ||
    isStoppedByBarrier(me, seen.own.yaw, shot.x, shot.z, pass.at) ||
    !kit.decides(`dodge ${key}`, kit.dodges)
  )
    return undefined;
  if (chordIsSettled(me) && kit.decides(`evasive move ${key}`, W.usesEvasiveMove)) {
    const evades = ({ def, framesToFire }: Play): boolean =>
      def.evade !== undefined ||
      (def.counter !== undefined && spec(me).counterShot !== undefined && pass.at > framesToFire);
    const move = BOOK[me.machine]![me.mode]!.find(
      (play) =>
        evades(play) &&
        hasAmmo(me, play) &&
        me.boost > (play.def.cost ?? 0) * 1.2 &&
        (free || routeOpen(me, play.key)),
    );
    if (move) {
      [mind.leverX, mind.leverY] = stepAcross(kit, now, shot, key);
      return [perform(kit, me, move), ...mind.plannedPads];
    }
  }
  if (locked) return dashOutOfAction(kit, now, shot, key, skill.avoidsWaste * W.dashesOutOfShot);
  if (
    shot.hunts &&
    me.boost > SYSTEM.boost.step + dashCost(me) &&
    kit.decides(`escape ${key}`, kit.dodges)
  )
    return stepThenDash(kit, now, shot, key);
  if (me.boost >= SYSTEM.boost.step || me.grounded)
    return stepMaybeTwice(kit, me, ...stepAcross(kit, now, shot, key));
  return free &&
    pass.at > 0 &&
    pass.off < W.guardShotWithin &&
    isInFront(me, axes, shot, W.inFrontCos) &&
    guards(kit, me, key, W.guardsWithoutBoost)
    ? planGuard(kit, 14)
    : undefined;
}

function answerTo(kit: Kit, now: Moment, threat: Threat, footing: Footing): Answer {
  const { me } = now;
  if (threat.kind === "mine") return steerOffMine(kit, now, threat);
  if (threat.kind === "pulse") return leavePulse(kit, now, threat, footing);
  if (threat.kind === "trap" || threat.target !== me.slot) return undefined;
  if (threat.kind === "turret") return dodgeTurret(kit, now, threat, footing);
  return threat.kind === "melee"
    ? answerMelee(kit, now, threat, footing)
    : dodgeShot(kit, now, threat, footing);
}

export function dodge(kit: Kit, now: Moment): number[] | null {
  const { me, seen } = now;
  if (
    kit.mind.dodgeCommittedFor > 0 ||
    fixed(me) ||
    (me.state === ST.step && me.stateFrame < 8) ||
    me.state === ST.land ||
    me.state === ST.guard ||
    me.state === ST.burst ||
    me.state === ST.recoil
  )
    return null;
  const footing: Footing = {
    axes: axesToward(
      me,
      seen.foes.find((foe) => foe.slot === aimedAt(me)),
    ),
    free: me.state !== ST.act && !me.action,
    locked:
      me.state === ST.act &&
      !me.meleeKey &&
      me.action?.weapon !== "melee" &&
      !(me.burstLeft > 0 && BURSTS[me.burstType]!.shotStep) &&
      !routeOpen(me, "step"),
  };
  for (const threat of seen.threats) {
    const answer = answerTo(kit, now, threat, footing);
    if (answer) return answer === "cannotMove" ? null : answer;
  }
  return null;
}
