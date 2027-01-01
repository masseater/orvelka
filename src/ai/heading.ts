import { atan2, len2, wrap } from "#/math.ts";
import { aimedAt, segmentHit, spec, ST, stepShut, type Fighter } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { axesToward, DIRECTIONS, hazardOf, STRAIGHT_DIRECTIONS } from "./axes.ts";
import { FLYING_BOOK } from "./book.ts";
import type { X, Y } from "./buttons.ts";
import type { Threat } from "./eye.ts";
import type { Kit } from "./kit.ts";
import { isInPlay, type Moment, type Scene } from "./scene.ts";
import { boostReserve } from "./steps.ts";

export function safetyOf(kit: Kit, now: Moment, x: number, z: number): number {
  const { w, me, seen } = now;
  const W = kit.weights.heading;
  const edge = Math.max(Math.abs(x), Math.abs(z)) - (w.stage.half - 26);
  const wall = segmentHit(w.stage, me.x, me.y + 8, me.z, x, me.y + 8, z);
  return (
    (edge > 0 ? -2 - edge / 8 : 0) -
    (wall >= 0 ? 2.4 * (1 - wall) : 0) -
    seen.threats.reduce((n, threat) => Math.max(n, hazardOf(threat, me, x, z, W)), 0)
  );
}

export function sideAwayFrom(kit: Kit, now: Moment, dx: number, dz: number): X {
  const { w, me, seen } = now;
  const { mind } = kit;
  const axes = axesToward(
    me,
    seen.foes.find((foe) => foe.slot === me.target),
  );
  const sideways = dx * axes.rightX + dz * axes.rightZ;
  const x: X =
    Math.abs(sideways) <= 2.5
      ? mind.leverX || (kit.random() < 0.5 ? 1 : -1)
      : sideways > 0
        ? -1
        : 1;
  const edge = w.stage.half - 14;
  return Math.abs(me.x + axes.rightX * x * 38) > edge ||
    Math.abs(me.z + axes.rightZ * x * 38) > edge
    ? (-x as X)
    : x;
}

const openSteps = (me: Fighter): typeof DIRECTIONS =>
  STRAIGHT_DIRECTIONS.filter(
    ([x, y]) =>
      !stepShut(me, x, y) && (x !== 0 || y < 0 || me.input.downAge >= SYSTEM.input.guardWindow),
  );

export function stepAcross(
  kit: Kit,
  now: Moment,
  threat: Threat,
  key: string,
  choices: typeof DIRECTIONS = openSteps(now.me),
): readonly [X, Y] {
  const { me, seen } = now;
  const { mind } = kit;
  const W = kit.weights.dodge;
  const side = mind.leverX || (kit.random() < 0.5 ? 1 : -1);
  const H = kit.weights.habit;
  const habit =
    kit.skill.wavers * W.sameSideHabit +
    mind.temper.repeats * H.stepsToFavouriteSide +
    mind.pressure * H.repeatsUnderPressure;
  if (kit.decides(`habit ${key}`, Math.min(H.repeatsAtMost, habit))) return [mind.favouriteSide, 0];
  const axes = axesToward(
    me,
    seen.foes.find((foe) => foe.slot === aimedAt(me)),
  );
  const untilStep = 3 * kit.skill.holdsButtonFor[0];
  const [dx, dz] = [threat.x - me.x - me.vx * untilStep, threat.z - me.z - me.vz * untilStep];
  const [nx, nz] =
    threat.lungeSpeed || threat.kind === "melee" || threat.kind === "turret"
      ? [-dx, -dz]
      : [threat.vx, threat.vz];
  const l = Math.max(0.01, len2(nx, nz));
  let best = -1e9;
  let chosen: readonly [X, Y] = [side, 0];
  for (const [x, y] of choices) {
    const q = W.stepLength / len2(x, y);
    const [ux, uz] = [
      (axes.forwardX * y + axes.rightX * x) * q,
      (axes.forwardZ * y + axes.rightZ * x) * q,
    ];
    const v =
      Math.min(W.stepLength, Math.abs((dx - ux) * nz - (dz - uz) * nx) / l) +
      safetyOf(kit, now, me.x + ux * 2, me.z + uz * 2) * W.mindsBadGround +
      (x === side ? 1 : 0) -
      (y ? 1 : 0);
    if (v <= best) continue;
    best = v;
    chosen = [x, y];
  }
  return chosen;
}

export function chooseDirection(kit: Kit, scene: Scene): void {
  const { w, me, seen } = scene;
  const { skill, mind } = kit;
  const W = kit.weights.heading;
  const axes = axesToward(me, scene.foe);
  const { leadsFoeBy } = kit.weights.moving;
  const foeX = scene.foe.x + scene.foe.vx * leadsFoeBy;
  const foeZ = scene.foe.z + scene.foe.vz * leadsFoeBy;
  const flying = me.state === ST.morph;
  const ahead = flying ? kit.weights.flying.looksAhead : 46;
  const gun =
    flying && !scene.underFire
      ? FLYING_BOOK[me.machine]!.find((play) => play.weapon === "main")
      : undefined;
  let best = -1e9;
  let chosen = DIRECTIONS[0]!;
  for (const [x, y] of DIRECTIONS) {
    const l = len2(x, y);
    const nx = me.x + ((axes.forwardX * y + axes.rightX * x) / l) * ahead;
    const nz = me.z + ((axes.forwardZ * y + axes.rightZ * x) / l) * ahead;
    const d = len2(foeX - nx, foeZ - nz);
    let v =
      (x ? W.sideways : 0) +
      (x && x === mind.leverX ? W.keepsSide : 0) +
      kit.random() * (W.randomness + skill.wavers);
    if (flying) {
      const yaw = atan2(nx - me.x, nz - me.z);
      if (gun && Math.abs(wrap(atan2(foeX - me.x, foeZ - me.z) - yaw)) < gun.gunArc)
        v += kit.weights.flying.facesFoe;
      v -= Math.abs(wrap(yaw - seen.own.yaw)) * kit.weights.flying.turningPenalty;
    }
    v -=
      Math.max(0, scene.preferredNear - d) / W.unitsPerPointTooNear +
      Math.max(0, d - scene.preferredFar) / W.unitsPerPointTooFar;
    v += safetyOf(kit, scene, nx, nz);
    for (const threat of seen.threats)
      if (threat.kind === "pulse" && threat.endsIn > 0)
        v -=
          Math.max(0, threat.radius - len2(nx - threat.x, nz - threat.z)) / W.unitsPerPointTooNear;
    if (scene.mate && isInPlay(scene.mate)) {
      const q = len2(scene.mate.x - nx, scene.mate.z - nz);
      v -= Math.max(0, W.keepsFromMate - q) / 24 + Math.max(0, q - spec(me).lock) / 60;
    }
    for (const foe of seen.foes)
      if (foe !== scene.foe && !foe.untouchable)
        v -= Math.max(0, W.keepsFromOtherFoe - len2(foe.x - nx, foe.z - nz)) / 24;
    const hidden = segmentHit(w.stage, nx, me.y + 12, nz, foeX, scene.foe.y + 9, foeZ) >= 0;
    if (hidden)
      v +=
        me.boost < boostReserve(kit, me) * 1.6
          ? W.hidesBehindCover * skill.avoidsWaste
          : -W.losesSight;
    if (v <= best) continue;
    best = v;
    chosen = [x, y];
  }
  [mind.leverX, mind.leverY] = chosen;
}
