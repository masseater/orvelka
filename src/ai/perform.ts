import {
  allReleased,
  ammoSlot,
  BTN,
  cutOpen,
  needsLoading,
  routeOpen,
  spec,
  ST,
  type Fighter,
} from "#/sim/index.ts";
import {
  actionsOf,
  SYSTEM,
  trunk,
  type ActionDef,
  type Lever,
  type MoveKey,
} from "#/tuning/index.ts";
import { BOOK, PLAYS, type MeleeStart, type Play } from "./book.ts";
import { chordIsSettled, leverPad, tapButton, type X, type Y } from "./buttons.ts";
import type { Kit } from "./kit.ts";
import { framesFromSpan } from "./notice.ts";
import type { Moment } from "./scene.ts";

export function hasAmmo(me: Fighter, play: Play): boolean {
  return actionsOf(spec(me))[play.slot]?.ammo === undefined || me.ammo[play.slot]! >= 1;
}

export function isCharged(me: Fighter, btn: number): boolean {
  const need = spec(me).charge;
  return btn === BTN.shot ? me.input.shotHold >= need.shot : me.input.meleeHold >= need.melee;
}

export function likingOf(kit: Kit, play: Play): number {
  return kit.weights.use?.[play.id] ?? play.weight;
}

function wantsCharge(kit: Kit, me: Fighter, weapon: "chargeShot" | "chargeMelee"): boolean {
  const play = BOOK[me.machine]![me.mode]!.find((p) => p.weapon === weapon);
  return play !== undefined && kit.mind.chargesAgainIn === 0 && hasAmmo(me, play);
}

export function holdCharge(kit: Kit, me: Fighter, d: number): void {
  const { mind } = kit;
  mind.chargeKeptFor =
    isCharged(me, BTN.shot) || isCharged(me, BTN.melee) ? mind.chargeKeptFor + 1 : 0;
  const isMeleeStyle = spec(me).character.style.melee > 0.5;
  if (isMeleeStyle && d < 70 && !isCharged(me, BTN.melee)) mind.heldButtons &= ~BTN.melee;
  const buffered = SYSTEM.input.buffer + 2;
  const isBusy =
    me.state === ST.land
      ? me.stateLength - me.stateFrame > buffered
      : me.state === ST.act && me.action !== null && me.action.total - me.moveFrame > buffered;
  if (!isBusy || !chordIsSettled(me)) return;
  if (
    !(mind.heldButtons & BTN.melee) &&
    !(isMeleeStyle && d < 110) &&
    !routeOpen(me, "melee") &&
    wantsCharge(kit, me, "chargeMelee")
  )
    mind.heldButtons |= BTN.melee;
  else if (
    !(mind.heldButtons & BTN.shot) &&
    !routeOpen(me, "main") &&
    wantsCharge(kit, me, "chargeShot")
  )
    mind.heldButtons |= BTN.shot;
}

export function emptinessRefilledBy(me: Fighter, key: MoveKey | "block"): number {
  return actionsOf(spec(me)).reduce(
    (n, a, k) =>
      (a?.ammo?.regain?.[key] ?? a?.ammo?.regain?.[trunk(key) as MoveKey])
        ? Math.max(n, 1 - me.ammo[k]! / a!.ammo!.max)
        : n,
    0,
  );
}

function leverFor(kit: Kit, play: Play): [X, Y] {
  const { mind } = kit;
  const side = mind.leverX || (kit.random() < 0.5 ? 1 : -1);
  if (play.lever) return play.lever === "side" ? [side, 0] : [0, play.lever === "fore" ? 1 : -1];
  const taken = (x: X, y: Y): boolean =>
    play.def.lever?.[(x ? "side" : y > 0 ? "fore" : "back") as Lever] !== undefined;
  const ways: [X, Y][] =
    play.def.glide?.toward === "lever"
      ? play.aim === "enter"
        ? [
            [side, 1],
            [0, 1],
          ]
        : [
            [side, 0],
            [side, -1],
          ]
      : [[mind.leverX, mind.leverY]];
  return ways.find(([x, y]) => (x || y) && !taken(x, y)) ?? [0, 0];
}

export function autofireFrames(kit: Kit, { loop }: ActionDef): number {
  const W = kit.weights.tempo;
  if (!loop) return 0;
  return loop.max
    ? loop.to + (loop.max - 2) * (loop.to - loop.from) + 2
    : W.autofiresFor + Math.floor(kit.random() * W.autofiresForSpread);
}

export function perform(kit: Kit, me: Fighter, play: Play): number {
  const { mind } = kit;
  kit.absorb(kit.weights.attention.absorbedByAttack);
  mind.pauseAfterFiring = Math.round(framesFromSpan(kit.skill.pausesAfterFiring, kit.random()));
  if (play.charged) {
    mind.heldButtons &= ~play.btn;
    mind.chargeKeptFor = 0;
    mind.chargesAgainIn = Math.round(
      (kit.weights.shooting.chargesAgainAfter +
        kit.random() * kit.weights.shooting.chargesAgainAfterSpread) /
        Math.max(0.5, likingOf(kit, play)) /
        (0.4 + 0.6 * kit.skill.avoidsWaste),
    );
    return leverPad(kit);
  }
  const [x, y] = leverFor(kit, play);
  const word = tapButton(kit, me, x, y, play.btn);
  mind.autofireLeft = autofireFrames(kit, play.def);
  if (play.weapon === "main" && wantsCharge(kit, me, "chargeShot")) mind.heldButtons |= BTN.shot;
  return word;
}

export function startMelee(kit: Kit, me: Fighter, c: MeleeStart): number {
  if (!isCharged(me, BTN.shot)) kit.mind.heldButtons &= ~BTN.shot;
  if (c.key === "fly") return tapButton(kit, me, kit.mind.leverX, kit.mind.leverY, BTN.melee);
  return tapButton(kit, me, c.x ? kit.mind.leverX || 1 : 0, c.y, BTN.melee);
}

export function reloadMain(kit: Kit, now: Moment): number | undefined {
  const { w, me } = now;
  const main = BOOK[me.machine]![me.mode]!.find((play) => play.weapon === "main");
  if (
    !main ||
    me.loading ||
    !needsLoading(me, main.def) ||
    !chordIsSettled(me) ||
    !kit.decides(`reload ${w.frame >> 4}`, kit.skill.avoidsWaste)
  )
    return undefined;
  return !me.action ||
    (ammoSlot(me.action) === main.slot &&
      allReleased(me.action, me.moveFrame - kit.mind.pauseAfterFiring))
    ? tapButton(kit, me, kit.mind.leverX, kit.mind.leverY, BTN.shot)
    : undefined;
}

export const chargeShotOf = (me: Fighter): Play => PLAYS.get(spec(me).actions.chargeShot.id)!;

export function chargeShotCuts(me: Fighter): boolean {
  return cutOpen(me, spec(me).actions.chargeShot);
}

export function fireCharge(kit: Kit, me: Fighter): number {
  return perform(kit, me, chargeShotOf(me));
}
