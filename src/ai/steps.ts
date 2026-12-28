import { BTN, dashCost, NEUTRAL, stepShut, type Fighter } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { EXACT_LEVER, leverPad, padOf, repeat, type X, type Y } from "./buttons.ts";
import type { Kit } from "./kit.ts";

export function boostReserve(kit: Kit, me: Fighter): number {
  return (
    dashCost(me) *
    (1 - kit.mind.lapse) *
    (kit.weights.moving.dashesKeptInReserve +
      kit.skill.avoidsWaste * kit.weights.moving.dashesKeptPerThrift)
  );
}

export function planStep(
  kit: Kit,
  me: Fighter,
  side: X,
  back: Y,
  hold = Math.max(kit.pressFrames(), kit.weights.moving.holdStepFor),
): number[] {
  const { mind } = kit;
  const W = kit.weights.moving;
  const [x, y]: [X, Y] = stepShut(me, side, back)
    ? [side ? (-side as X) : mind.leverX || 1, 0]
    : [side, back];
  const p = padOf(x, y) | EXACT_LEVER;
  mind.cutStepAt =
    kit.random() < W.rideWholeStep
      ? Infinity
      : W.cutStepAfter + Math.floor(kit.random() * W.cutStepAfterSpread);
  const same = me.input.x === x && me.input.y === y;
  return [
    ...repeat(same ? kit.pressFrames() : 0, NEUTRAL),
    ...repeat(kit.pressFrames(), p),
    ...repeat(kit.pressFrames(), NEUTRAL),
    ...repeat(hold, p),
  ];
}

export function doubleTapFrames(kit: Kit, me: Fighter): number {
  return me.input.jumpAge < SYSTEM.input.doubleTap ? 0 : 2 * kit.skill.holdsButtonFor[0];
}

export function dash(kit: Kit, me: Fighter): number {
  const { mind } = kit;
  const input = me.input;
  const W = kit.weights.moving;
  const chord = SYSTEM.input.chord;
  const release = Math.max(
    0,
    input.btn & BTN.shot ? chord - input.shotAge : 0,
    input.btn & BTN.melee ? chord - input.meleeAge : 0,
    input.btn & BTN.jump ? kit.pressFrames() : 0,
  );
  mind.headingLeft = W.dashFor + Math.floor(((kit.random() + kit.random()) / 2) * W.dashForSpread);
  mind.driftLeft = 0;
  mind.dashesLeft--;
  mind.plannedPads = [
    ...repeat(release, leverPad(kit)),
    ...repeat(kit.pressFrames(), leverPad(kit, BTN.jump)),
    ...repeat(kit.pressFrames(), leverPad(kit)),
    ...repeat(kit.pressFrames(), leverPad(kit, BTN.jump)),
  ];
  return mind.plannedPads.shift()!;
}

function startDrift(kit: Kit): void {
  const W = kit.weights.moving;
  kit.mind.driftLeft = Math.floor(
    (W.driftFor + kit.random() * W.driftForSpread) * kit.tacticWeights.drifting,
  );
}

export function hopOutOfStep(kit: Kit, me: Fighter, brief: boolean): number {
  const W = kit.weights.moving;
  startDrift(kit);
  kit.mind.plannedPads = [
    ...repeat(me.input.btn & BTN.jump ? kit.pressFrames() : 0, leverPad(kit)),
    ...repeat(
      brief ? kit.pressFrames() : W.riseFor + Math.floor(kit.random() * W.riseForSpread),
      leverPad(kit, BTN.jump),
    ),
  ];
  return kit.mind.plannedPads.shift()!;
}

export function hop(kit: Kit): number {
  const W = kit.weights.moving;
  startDrift(kit);
  kit.mind.plannedPads = [
    ...repeat(2 + Math.floor(kit.random() * W.coastBeforeHop), NEUTRAL),
    padOf(0, 0, BTN.jump),
    ...repeat(W.riseFor + Math.floor(kit.random() * W.riseForSpread), leverPad(kit, BTN.jump)),
  ];
  return kit.mind.plannedPads.shift()!;
}

export function coast(kit: Kit): number {
  startDrift(kit);
  kit.mind.plannedPads = repeat(4, NEUTRAL);
  return NEUTRAL;
}

export function stepAside(kit: Kit, me: Fighter): number {
  startDrift(kit);
  kit.mind.plannedPads = planStep(kit, me, kit.mind.leverX || 1, 0);
  return kit.mind.plannedPads.shift()!;
}
