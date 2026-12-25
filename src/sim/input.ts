import { CMD, SYSTEM, type Button, type Cmd, type Weapon } from "#/tuning/index.ts";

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

export interface InputState {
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
  cmd: Cmd;
  cmdAge: number;
  cmdX: number;
  cmdY: number;
  cmdLeverHeld: number;
  cmdRootX: number;
  heldBack: number;
  next: Cmd;
  nextX: number;
  nextY: number;
  nextLeverHeld: number;
  nextRootX: number;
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
  cmd: CMD.none,
  cmdAge: 99,
  cmdX: 0,
  cmdY: 0,
  cmdLeverHeld: 0,
  cmdRootX: 0,
  heldBack: 0,
  next: CMD.none,
  nextX: 0,
  nextY: 0,
  nextLeverHeld: 0,
  nextRootX: 0,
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
const leans = (x: number, y: number): boolean => x !== 0 || y !== 0;
const mashes = (s: InputState, cmd: Cmd, was: Cmd, x: number, y: number): boolean =>
  cmd === was &&
  LEANT.has(cmd) &&
  leans(x, y) &&
  !leans(s.x, s.y) &&
  s.leanAge <= SYSTEM.input.leanBuffer;

function stamp(s: InputState, cmd: Cmd): void {
  if (LEANT.has(cmd) && leans(s.x, s.y)) s.leanAge = 0;
}

function queueNext(s: InputState, cmd: Cmd): void {
  if (mashes(s, cmd, s.next, s.nextX, s.nextY)) return;
  stamp(s, cmd);
  s.next = cmd;
  s.nextX = s.x;
  s.nextY = s.y;
  s.nextLeverHeld = s.leverHeld;
  s.nextRootX = s.rootX;
}

function register(s: InputState, cmd: Cmd): void {
  if ((s.heldBack && AFTER[s.cmd]?.has(cmd)) || mashes(s, cmd, s.cmd, s.cmdX, s.cmdY))
    return queueNext(s, cmd);
  stamp(s, cmd);
  s.cmd = cmd;
  s.cmdAge = 0;
  s.cmdX = s.x;
  s.cmdY = s.y;
  s.cmdLeverHeld = s.leverHeld;
  s.cmdRootX = s.rootX;
  s.next = CMD.none;
}

export function takeQueued(s: InputState): void {
  if (s.next === CMD.none) return;
  s.cmd = s.next;
  s.cmdAge = 0;
  s.cmdX = s.nextX;
  s.cmdY = s.nextY;
  s.cmdLeverHeld = s.nextLeverHeld;
  s.cmdRootX = s.nextRootX;
  s.next = CMD.none;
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

export function readInput(
  s: InputState,
  word: number,
  chargeShot: number,
  chargeMelee: number,
  frozen = false,
  morphs = false,
  stuck = false,
  burstReady = false,
  stopped = false,
  halted = false,
): void {
  const p = unpackPad(word);
  s.prevBtn = s.btn;
  s.prevX = s.x;
  s.prevY = s.y;
  s.x = p.x;
  s.y = p.y;
  s.btn = p.btn;
  s.heldBack = stuck || stopped ? 2 : Math.max(0, s.heldBack - 1);
  if (!stopped && (!stuck || s.cmdAge > 0)) s.cmdAge = Math.min(99, s.cmdAge + 1);
  if (s.x !== s.rootX) s.rootX = 0;
  s.leverHeld = s.x || s.y ? Math.min(99, s.leverHeld + 1) : 0;
  s.leverStill = s.leverHeld ? 0 : Math.min(99, s.leverStill + 1);
  if (s.cmdAge > SYSTEM.input.buffer) {
    s.cmd = CMD.none;
    takeQueued(s);
  }
  s.tapAge = Math.min(99, s.tapAge + 1);
  s.downAge = Math.min(99, s.downAge + 1);
  s.jumpAge = Math.min(99, s.jumpAge + 1);
  s.shotAge = Math.min(99, s.shotAge + 1);
  s.meleeAge = Math.min(99, s.meleeAge + 1);
  s.leanAge = Math.min(99, s.leanAge + 1);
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
      (s.heldBack > 0 && (s.cmd === CMD.dash || s.next === CMD.dash));
    if (dash) s.jumpAge = 50;
    if (stepped) {
      register(s, CMD.step);
      queueNext(s, CMD.jump);
    } else register(s, dash ? CMD.dash : CMD.jump);
  } else if (press & BTN.melee) register(s, CMD.melee);
  else if (press & BTN.shot) register(s, CMD.main);

  s.shotHold = charge(s, s.shotHold, BTN.shot, chargeShot, CMD.chargeShot, frozen, halted);
  s.meleeHold = charge(s, s.meleeHold, BTN.melee, chargeMelee, CMD.chargeMelee, frozen, halted);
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
