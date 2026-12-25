import { BTN, NEUTRAL, routeOpen, spec } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { chordIsSettled, EXACT_LEVER, leverPad, padOf, repeat } from "./buttons.ts";
import { attackKey, tooLateFor } from "./dodge.ts";
import { closestPass } from "./eye.ts";
import { chooseDirection, sideAwayFrom } from "./heading.ts";
import type { Kit } from "./kit.ts";
import type { Scene } from "./scene.ts";
import { boostReserve } from "./steps.ts";

export function wantsToFly(kit: Kit, scene: Scene): boolean {
  const { me } = scene;
  const morph = spec(me).morph;
  const W = kit.weights.flying;
  if (
    !morph ||
    !chordIsSettled(me) ||
    (me.action && !routeOpen(me, "morph")) ||
    me.boost < morph.cost + morph.drain * W.needsBoostForFrames
  )
    return false;
  return (
    kit.random() <
    (spec(me).character.style.fly ?? 0) *
      (scene.distance > scene.preferredFar
        ? W.takesOffWhenFar
        : scene.distance < scene.preferredNear
          ? W.takesOffWhenNear
          : 1) *
      (scene.underFire ? W.takesOffUnderFire : 1)
  );
}

export function takeOff(kit: Kit, scene: Scene): number {
  const { me } = scene;
  const { mind } = kit;
  const W = kit.weights.flying;
  if (mind.leverX === 0 && me.input.downAge <= SYSTEM.input.guardWindow + 4)
    mind.leverX = kit.random() < 0.5 ? 1 : -1;
  const up = padOf(0, 0, BTN.jump) | EXACT_LEVER;
  const upAndOn = padOf(mind.leverX, mind.leverY, BTN.jump) | EXACT_LEVER;
  mind.headingLeft = W.keepsHeadingFor;
  mind.flightLeft = W.fliesFor + Math.floor(kit.random() * W.fliesForSpread);
  mind.flightHeight =
    me.y +
    kit.random() * (scene.distance > scene.preferredFar ? W.climbsWhenFar : W.climbsWhenNear);
  mind.nextAttackIn = Math.min(mind.nextAttackIn, W.firstAttackWithin);
  mind.followUp = "";
  mind.plannedPads = [
    ...repeat(kit.pressFrames(), up),
    ...repeat(kit.pressFrames(), upAndOn),
    ...repeat(kit.pressFrames(), up),
    upAndOn,
  ];
  return mind.plannedPads.shift()!;
}

export function fly(kit: Kit, scene: Scene): number {
  const { me, seen } = scene;
  const { skill, mind } = kit;
  const { flying: W, dodge } = kit.weights;
  mind.flightLeft--;
  const incoming = seen.threats.find((threat) => {
    if (
      threat.target !== me.slot ||
      threat.kind === "mine" ||
      threat.kind === "melee" ||
      threat.kind === "turret"
    )
      return false;
    const pass = closestPass(threat, me);
    return (
      pass.at >= tooLateFor(kit, threat) &&
      pass.at < dodge.stepBeforeShot &&
      pass.off < dodge.shotPassesWithin &&
      kit.decides(`dodge ${attackKey(threat)}`, skill.dodges)
    );
  });
  if (incoming && mind.headingLeft > 0) {
    mind.leverX = mind.leverX || sideAwayFrom(kit, scene, incoming.x - me.x, incoming.z - me.z);
    mind.leverY = 0;
  } else if (--mind.headingLeft <= 0) {
    chooseDirection(kit, scene);
    mind.headingLeft = W.keepsHeadingFor + Math.floor(kit.random() * W.keepsHeadingForSpread);
  }
  if (
    me.stateFrame > SYSTEM.morph.minFrames &&
    (me.boost < boostReserve(kit, me) || (mind.flightLeft <= 0 && !incoming))
  ) {
    mind.plannedPads = repeat(SYSTEM.morph.exitRest, NEUTRAL);
    return NEUTRAL;
  }
  return leverPad(kit, me.y < mind.flightHeight ? BTN.jump : 0);
}
