import { atan2, len2, len3, wrap } from "#/math.ts";
import { limp, ORDER, segmentHit, spec, ST, type Fighter } from "#/sim/index.ts";
import { leapFrames, SYSTEM } from "#/tuning/index.ts";
import { distanceFromPath } from "./axes.ts";
import { PLAYS, type Play } from "./book.ts";
import {
  isClosingIn,
  isUnderFire,
  isWatched,
  openingOf,
  type Foe,
  type Mate,
  type Opening,
  type Own,
  type Place,
  type Sight,
} from "./eye.ts";
import type { Kit } from "./kit.ts";
import { guessLanding } from "./temper.ts";

export interface Moment {
  w: Place;
  me: Fighter;
  seen: Sight;
}

export interface Scene extends Moment {
  foe: Foe;
  distance: number;
  above: number;
  opening: Opening | null;
  misreading: number;
  redLock: boolean;
  own: Own;
  underFire: boolean;
  underGunfire: boolean;
  watched: boolean;
  foeBehindCover: boolean;
  bearing: number;
  foeIsPulsing: boolean;
  foeIsClosing: boolean;
  chased: boolean;
  watchedFromAfar: boolean;
  preferredNear: number;
  preferredFar: number;
  mate: Mate | undefined;
  mateInTrouble: boolean;
  mateInWay: boolean;
}

export const isInPlay = (f: Mate): boolean => f.state !== ST.dead && f.state !== ST.enter;

export function isInTrouble(seen: Sight, f: Mate): boolean {
  return (
    isInPlay(f) &&
    (f.state === ST.land ||
      (f.state >= ST.stagger && f.state <= ST.getUp) ||
      (!f.grounded && f.boost < SYSTEM.boostMax * 0.2)) &&
    isUnderFire(seen, f.slot, f.x, f.z)
  );
}

export const isBehindCover = ({ w, me, foe }: Scene): boolean =>
  segmentHit(w.stage, me.x, me.y + 12, me.z, foe.x, foe.y + SYSTEM.body.center, foe.z) >= 0;

export function readScene(kit: Kit, now: Moment, foe: Foe, mateInTrouble: boolean): Scene {
  const { w, me, seen } = now;
  const { mate } = seen;
  const order = mate?.order ?? 0;
  const [near, far] = spec(me).character.range;
  const W = kit.weights.spacing;
  const { shareOfHits } = kit.mind;
  const scale =
    (order === ORDER.forward ? W.orderedForward : order === ORDER.back ? W.orderedBack : 1) *
    (mate === undefined || !isInPlay(mate) || me.burstLeft > 0 || shareOfHits === 0.5
      ? 1
      : shareOfHits < 0.5
        ? 1 + W.backsOffWhenSparingHp * kit.skill.playsForTeam
        : 1 - W.stepsUpWhenTakingHits * kit.skill.playsForTeam) *
    kit.tacticWeights.distance *
    kit.tideWeights.distance;
  const dx = foe.x - me.x;
  const dz = foe.z - me.z;
  return {
    ...now,
    foe,
    distance: len3(dx, foe.y - me.y, dz),
    above: me.y - foe.y,
    opening: guessLanding(kit, foe, openingOf(w, foe, me.slot)),
    misreading: 1 + kit.misreads(`timing ${foe.slot}.${foe.since}`),
    redLock: seen.own.redLock,
    own: seen.own,
    preferredNear: near * scale,
    preferredFar: far * scale,
    mate,
    mateInTrouble,
    mateInWay:
      mate !== undefined &&
      isInPlay(mate) &&
      distanceFromPath(me, foe.x, foe.z, mate) < kit.weights.shooting.clearOfMate &&
      kit.decides(`mate in way ${w.frame >> 5}`, kit.skill.playsForTeam),
    underFire: isUnderFire(seen, me.slot, me.x, me.z),
    underGunfire: isUnderFire(seen, me.slot, me.x, me.z, false),
    foeIsClosing: isClosingIn(foe, me),
    chased: seen.foes.some(
      (f) =>
        f.target === me.slot &&
        !f.untouchable &&
        len2(f.x - me.x, f.z - me.z) < W.chasedWithin &&
        isClosingIn(f, me),
    ),
    watchedFromAfar: isWatched(seen, me, SYSTEM.fog.clear),
    watched: isWatched(seen, me),
    foeBehindCover: false,
    bearing: Math.abs(wrap(atan2(dx, dz) - seen.own.yaw)),
    foeIsPulsing: seen.threats.some(
      (threat) => threat.kind === "pulse" && threat.by === foe.slot && threat.endsIn > 0,
    ),
  };
}

export const shoots = ({ def }: Play): boolean => (def.spawns?.[0]?.shot.dmg ?? 0) > 0;
export const powerRate = (dmg: number): number => Math.min(1.8, Math.max(0.6, dmg / 75));
export const placedDamage = (play: Play, { own }: Scene): number =>
  play.triggersPlaced ? own.placedShots.reduce((n, r) => (r.id === play.id ? n + r.dmg : n), 0) : 0;
export const ownPoolIsOut = ({ own }: Scene): boolean =>
  own.shotsOut.some((id) => PLAYS.get(id)?.wornAs === "pool");
export const framesToHit = (play: Play, { foe, distance, above }: Scene): number => {
  const { lobFrames, lobFramesMin } = SYSTEM.shot;
  if (play.def.dive) return leapFrames(play.def, SYSTEM.melee.bladeTall, above);
  const { framesToFire, speed, startsAhead } = limp(foe) ? play.atHelplessFoe : play;
  return play.lobSpeed && limp(foe)
    ? framesToFire -
        lobFrames +
        Math.min(lobFrames, Math.max(lobFramesMin, distance / play.lobSpeed))
    : framesToFire + Math.max(0, distance - startsAhead) / speed;
};
export const leapLandsOn = (play: Play, scene: Scene): boolean => {
  const { me, foe, opening } = scene;
  const { dive, blow } = play.def;
  const arrival = framesToHit(play, scene) * scene.misreading;
  if (opening ? arrival > opening.to : foe.state === ST.land) return false;
  if (limp(foe)) return true;
  const movesFor = opening?.isLanding ? Math.min(opening.from, arrival) : arrival;
  const [dx, dz] = [foe.x - me.x, foe.z - me.z];
  const l = Math.max(0.01, len2(dx, dz));
  const ahead = (dive!.gap ?? SYSTEM.dive.gap) + ((foe.vx * dx + foe.vz * dz) / l) * movesFor;
  const aside = (Math.abs(foe.vx * dz - foe.vz * dx) / l) * movesFor;
  return len2(ahead, aside) <= blow!.reach && atan2(aside, ahead) <= blow!.arc;
};
