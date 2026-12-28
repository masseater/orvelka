import {
  CMD,
  SYSTEM,
  type Button,
  type Cmd,
  type MachineSpec,
  type Weapon,
} from "#/tuning/index.ts";
import { NOTHING, SPENT, age, askWhileHeld, older, type Ask, type Asks } from "./ask.ts";

export const BTN = {
  shot: 1,
  melee: 2,
  jump: 4,
  search: 8,
  sub: 16,
  spShot: 32,
  spMelee: 64,
  burst: 128,
  order: 256,
} as const;

export interface Pad {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
  btn: number;
}

export const packPad = (p: Pad): number => (p.x + 1) | ((p.y + 1) << 2) | (p.btn << 4);
export const unpackPad = (w: number): Pad => ({
  x: ((w & 3) - 1) as Pad["x"],
  y: (((w >> 2) & 3) - 1) as Pad["y"],
  btn: w >> 4,
});
export const NEUTRAL = packPad({ x: 0, y: 0, btn: 0 });

const GRIP: Record<Weapon | "melee", readonly [single: number, chord: number]> = {
  main: [BTN.shot, 0],
  melee: [BTN.melee, 0],
  sub: [BTN.sub, BTN.shot | BTN.melee],
  spShot: [BTN.spShot, BTN.shot | BTN.jump],
  spMelee: [BTN.spMelee, BTN.melee | BTN.jump],
  chargeShot: [0, 0],
  chargeMelee: [0, 0],
  super: [BTN.burst, 0],
};
export function gripped(btn: number, by: Weapon | "melee"): boolean {
  const [single, chord] = GRIP[by];
  return (btn & single) !== 0 || (chord !== 0 && (btn & chord) === chord);
}

export interface InputState extends Asks {
  x: number;
  y: number;
  btn: number;
  prevBtn: number;
  prevX: number;
  prevY: number;
  tapX: number;
  tapY: number;
  tapAge: number;
  downAge: number;
  jumpAge: number;
  shotAge: number;
  meleeAge: number;
  shotHold: number;
  meleeHold: number;
  lift: Cmd;
  heldBack: number;
  rootX: number;
  leanAge: number;
  leverHeld: number;
  leverStill: number;
  searchHit: number;
  orderHit: number;
  jumpEdge: number;
}

export function joined(s: InputState, by: Weapon): boolean {
  const [, chord] = GRIP[by];
  const late = Math.max(
    chord & BTN.shot ? s.shotAge : 0,
    chord & BTN.melee ? s.meleeAge : 0,
    chord & BTN.jump ? s.jumpAge : 0,
  );
  return chord !== 0 && late <= SYSTEM.input.chord;
}

export const createInput = (): InputState => ({
  x: 0,
  y: 0,
  btn: 0,
  prevBtn: 0,
  prevX: 0,
  prevY: 0,
  tapX: 0,
  tapY: 0,
  tapAge: 99,
  downAge: 99,
  jumpAge: 99,
  shotAge: 99,
  meleeAge: 99,
  shotHold: 0,
  meleeHold: 0,
  ask: NOTHING,
  askAge: SPENT,
  askHeld: 0,
  next: NOTHING,
  nextHeld: 0,
  lift: CMD.none,
  heldBack: 0,
  rootX: 0,
  leanAge: 99,
  leverHeld: 0,
  leverStill: 0,
  searchHit: 0,
  orderHit: 0,
  jumpEdge: 0,
});

const BLOWS = [CMD.main, CMD.sub, CMD.melee, CMD.chargeShot, CMD.chargeMelee, CMD.guard] as const;
const AFTER: Partial<Record<Cmd, ReadonlySet<Cmd>>> = {
  [CMD.step]: new Set([...BLOWS, CMD.spShot, CMD.spMelee, CMD.jump, CMD.dash]),
  [CMD.dash]: new Set([...BLOWS, CMD.spShot, CMD.spMelee]),
  [CMD.jump]: new Set(BLOWS),
};

const LEANT: ReadonlySet<Cmd> = new Set([CMD.sub, CMD.spShot, CMD.spMelee, CMD.melee]);
const leans = ({ x, y }: { x: number; y: number }): boolean => x !== 0 || y !== 0;
const mashes = (s: InputState, cmd: Cmd, was: Ask): boolean =>
  cmd === was.cmd &&
  LEANT.has(cmd) &&
  leans(was) &&
  !leans(s) &&
  s.leanAge <= SYSTEM.input.leanBuffer;

const askNow = (s: InputState, cmd: Cmd): Ask => ({
  cmd,
  x: s.x,
  y: s.y,
  leverHeld: s.leverHeld,
  rootX: s.rootX,
});

function stamp(s: InputState, cmd: Cmd): void {
  if (LEANT.has(cmd) && leans(s)) s.leanAge = 0;
}

function queueNext(s: InputState, cmd: Cmd): void {
  if (mashes(s, cmd, s.next)) return;
  stamp(s, cmd);
  s.next = askNow(s, cmd);
  s.nextHeld = 1;
}

function register(s: InputState, cmd: Cmd): void {
  if ((s.heldBack && AFTER[s.ask.cmd]?.has(cmd)) || mashes(s, cmd, s.ask)) return queueNext(s, cmd);
  stamp(s, cmd);
  s.ask = askNow(s, cmd);
  s.askAge = 0;
  s.askHeld = 1;
  s.next = NOTHING;
}

function charge(
  s: InputState,
  hold: number,
  button: number,
  full: number,
  cmd: Cmd,
  frozen: boolean,
  halted: boolean,
): number {
  if (!full) return 0;
  if (s.btn & button) return frozen || halted ? hold : Math.min(full, hold + 1);
  if (s.prevBtn & button && hold >= full) {
    register(s, cmd);
    return 0;
  }
  return halted ? hold : Math.max(0, hold - SYSTEM.charge.drain);
}

const FACE = BTN.shot | BTN.melee | BTN.jump;
const allWithin = (s: InputState, frames: number): boolean =>
  (s.btn & FACE) === FACE && Math.max(s.shotAge, s.meleeAge, s.jumpAge) <= frames;

export interface Charges {
  shot: number;
  melee: number;
}
export const chargesOf = ({ charge: full, actions }: MachineSpec): Charges => ({
  shot: full.shot,
  melee: actions.chargeMelee ? full.melee : 0,
});

export interface Body {
  charges: Charges;
  morphs: boolean;
  burstReady: boolean;
  frozen: boolean;
  pinned: boolean;
  stopped: boolean;
  halted: boolean;
  hurt: boolean;
  lifting: boolean;
}

function isHeld(s: InputState, { cmd, x, y }: Ask, charges: Charges): boolean {
  const jump = (s.btn & BTN.jump) !== 0;
  const leaning = s.x * x + s.y * y > 0;
  switch (cmd) {
    case CMD.jump:
    case CMD.dash:
      return jump;
    case CMD.step:
    case CMD.guard:
      return leaning;
    case CMD.morph:
      return jump && leaning;
    case CMD.main:
      return !charges.shot && gripped(s.btn, "main");
    case CMD.melee:
      return !charges.melee && gripped(s.btn, "melee");
    case CMD.sub:
      return gripped(s.btn, "sub");
    case CMD.spShot:
      return gripped(s.btn, "spShot");
    case CMD.spMelee:
      return gripped(s.btn, "spMelee");
    case CMD.burst:
      return gripped(s.btn, "super") || (s.btn & FACE) === FACE;
    default:
      return false;
  }
}

function resumeLift(s: InputState, { hurt, lifting }: Body): void {
  const owed = s.ask.cmd === s.lift || s.next.cmd === s.lift;
  if (!(s.btn & BTN.jump) || !(hurt || lifting || owed)) s.lift = CMD.none;
  if (hurt && s.lift !== CMD.none && s.ask.cmd === CMD.none) askWhileHeld(s, askNow(s, s.lift));
}

export function readInput(s: InputState, word: number, body: Body): void {
  const { charges, morphs, burstReady, frozen, pinned, stopped, halted } = body;
  const p = unpackPad(word);
  s.prevBtn = s.btn;
  s.prevX = s.x;
  s.prevY = s.y;
  s.x = p.x;
  s.y = p.y;
  s.btn = p.btn;
  s.heldBack = pinned || stopped ? 2 : Math.max(0, s.heldBack - 1);
  age(s, (ask) => isHeld(s, ask, charges), stopped || (pinned && s.askAge === 0));
  if (s.x !== s.rootX) s.rootX = 0;
  s.leverHeld = leans(s) ? older(s.leverHeld) : 0;
  s.leverStill = s.leverHeld ? 0 : older(s.leverStill);
  s.tapAge = older(s.tapAge);
  s.downAge = older(s.downAge);
  s.jumpAge = older(s.jumpAge);
  s.shotAge = older(s.shotAge);
  s.meleeAge = older(s.meleeAge);
  s.leanAge = older(s.leanAge);
  const press = s.btn & ~s.prevBtn;
  s.searchHit = press & BTN.search ? 1 : 0;
  s.orderHit = press & BTN.order ? 1 : 0;
  s.jumpEdge = press & BTN.jump ? 1 : 0;

  const moved = s.x !== s.prevX || s.y !== s.prevY;
  let stepped = false;
  if (moved && (s.x !== 0 || s.y !== 0)) {
    if (s.tapAge <= SYSTEM.input.doubleTap && s.tapX === s.x && s.tapY === s.y) {
      stepped = true;
      s.tapAge = 99;
    } else {
      s.tapX = s.x;
      s.tapY = s.y;
      s.tapAge = 0;
    }
  }
  if (moved && s.x === 0 && s.y === 1 && s.downAge <= SYSTEM.input.guardWindow)
    register(s, CMD.guard);
  else if (stepped) register(s, morphs && s.btn & s.prevBtn & BTN.jump ? CMD.morph : CMD.step);
  if (s.x === 0 && s.y === -1) s.downAge = 0;
  else if (s.x !== 0) s.downAge = 99;

  if (press & BTN.shot) s.shotAge = 0;
  if (press & BTN.melee) s.meleeAge = 0;
  const wasJump = s.jumpAge;
  if (press & BTN.jump) s.jumpAge = 0;
  const near = SYSTEM.input.chord;
  const a = s.shotAge <= near && (s.btn & BTN.shot) !== 0;
  const b = s.meleeAge <= near && (s.btn & BTN.melee) !== 0;
  const c = s.jumpAge <= near && (s.btn & BTN.jump) !== 0;
  const face = press & FACE;

  if (press & BTN.burst || (face && allWithin(s, burstReady ? SYSTEM.input.burst : near)))
    register(s, CMD.burst);
  else if (press & BTN.sub || (face && a && b)) register(s, CMD.sub);
  else if (press & BTN.spShot || (face && a && c)) register(s, CMD.spShot);
  else if (press & BTN.spMelee || (face && b && c)) register(s, CMD.spMelee);
  else if (press & BTN.jump) {
    const dash =
      wasJump <= SYSTEM.input.doubleTap ||
      (s.heldBack > 0 && (s.ask.cmd === CMD.dash || s.next.cmd === CMD.dash));
    if (dash) s.jumpAge = 50;
    s.lift = dash && !stepped ? CMD.dash : CMD.jump;
    if (stepped) {
      register(s, CMD.step);
      queueNext(s, CMD.jump);
    } else register(s, s.lift);
  } else if (press & BTN.melee) register(s, CMD.melee);
  else if (press & BTN.shot) register(s, CMD.main);

  resumeLift(s, body);

  s.shotHold = charge(s, s.shotHold, BTN.shot, charges.shot, CMD.chargeShot, frozen, halted);
  s.meleeHold = charge(s, s.meleeHold, BTN.melee, charges.melee, CMD.chargeMelee, frozen, halted);
}

export const ARM: Partial<Record<Cmd, Weapon>> = {
  [CMD.main]: "main",
  [CMD.sub]: "sub",
  [CMD.spShot]: "spShot",
  [CMD.spMelee]: "spMelee",
  [CMD.chargeShot]: "chargeShot",
  [CMD.chargeMelee]: "chargeMelee",
};

export const PRESS: Partial<Record<Cmd, Button>> = {
  [CMD.main]: "main",
  [CMD.sub]: "sub",
  [CMD.spShot]: "spShot",
  [CMD.spMelee]: "spMelee",
  [CMD.melee]: "melee",
};
