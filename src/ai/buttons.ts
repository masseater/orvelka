import { BTN, packPad, unpackPad, type Fighter, type Pad } from "#/sim/index.ts";
import { CMD, SYSTEM } from "#/tuning/index.ts";
import type { Kit } from "./kit.ts";

export type X = Pad["x"];
export type Y = Pad["y"];
export const EXACT_LEVER = 1 << 20;
const RELEASE_SHOT = 1 << 21;
const RELEASE_MELEE = 1 << 22;
const ATTACK_BUTTONS = BTN.shot | BTN.melee | BTN.sub | BTN.spShot | BTN.spMelee | BTN.burst;
export const padOf = (x: X, y: Y, btn = 0): number => packPad({ x, y, btn });
export const repeat = (n: number, word: number): number[] => Array.from({ length: n }, () => word);
export const awaitsPress = ({ plannedPress, input }: Fighter): boolean =>
  plannedPress !== 0 || (input.cmd !== CMD.none && input.cmdAge <= SYSTEM.input.buffer);

export function chordIsSettled(me: Fighter): boolean {
  const i = me.input;
  const n = SYSTEM.input.chord;
  return !(
    (i.btn & BTN.shot && i.shotAge < n) ||
    (i.btn & BTN.melee && i.meleeAge < n) ||
    (i.btn & BTN.jump && i.jumpAge < n)
  );
}

export function leverPad(kit: Kit, btn = 0): number {
  return padOf(kit.mind.leverX, kit.mind.leverY, btn);
}

export function tapButton(kit: Kit, me: Fighter, x: X, y: Y, btn: number): number {
  const lift = btn === BTN.shot ? RELEASE_SHOT : btn === BTN.melee ? RELEASE_MELEE : 0;
  kit.mind.plannedPads = [
    ...repeat(me.input.btn & btn ? kit.pressFrames() : 0, padOf(x, y) | lift),
    ...repeat(kit.pressFrames(), padOf(x, y, btn)),
  ];
  return kit.mind.plannedPads.shift()!;
}

export function press(kit: Kit, me: Fighter, word: number): number {
  const { mind } = kit;
  const input = me.input;
  const pad = unpackPad(word & 0xfffff);
  const released = (word & RELEASE_SHOT ? BTN.shot : 0) | (word & RELEASE_MELEE ? BTN.melee : 0);
  if (mind.autofireLeft > 0) mind.autofireLeft--;
  pad.btn |= (mind.heldButtons | (mind.autofireLeft > 0 ? BTN.shot : 0)) & ~released;
  const turned = pad.x !== input.x || pad.y !== input.y;
  if (
    !(word & EXACT_LEVER) &&
    turned &&
    (pad.x || pad.y) &&
    !(pad.btn & ~input.btn & ATTACK_BUTTONS)
  ) {
    const wouldDoubleTap =
      input.tapAge < SYSTEM.input.doubleTap && input.tapX === pad.x && input.tapY === pad.y;
    if (
      wouldDoubleTap ||
      (pad.x === 0 && pad.y === 1 && input.downAge < SYSTEM.input.guardWindow)
    ) {
      if (pad.x === 0) pad.x = mind.leverX || 1;
      else pad.y = pad.y === 0 ? 1 : 0;
    }
  }
  return packPad(pad);
}
