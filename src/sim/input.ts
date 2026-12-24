import { CMD, SYSTEM, type Cmd, type Weapon } from "../tuning.ts";

export const BTN = {
  shot: 1, melee: 2, jump: 4, search: 8, sub: 16, spShot: 32, spMelee: 64, burst: 128, order: 256,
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
  main: [BTN.shot, 0], melee: [BTN.melee, 0], sub: [BTN.sub, BTN.shot | BTN.melee], spShot: [BTN.spShot, BTN.shot | BTN.jump], spMelee: [BTN.spMelee, BTN.melee | BTN.jump],
  chargeShot: [0, 0], chargeMelee: [0, 0], super: [BTN.burst, 0],
};
export function gripped(btn: number, by: Weapon | "melee"): boolean {
  const [single, chord] = GRIP[by];
  return (btn & single) !== 0 || (chord !== 0 && (btn & chord) === chord);
}

export interface InputState {
  x: number;
  y: number;
  btn: number;
  prev: number;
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
  cmdRest: number;
  pent: number;
  next: Cmd;
  nextX: number;
  nextY: number;
  nextRest: number;
  leanAge: number;
  rest: number;
  still: number;
  searchHit: number;
  orderHit: number;
  jumpEdge: number;
}

export function joined(s: InputState, by: Weapon): boolean {
  const [, chord] = GRIP[by];
  const late = Math.max(chord & BTN.shot ? s.shotAge : 0, chord & BTN.melee ? s.meleeAge : 0, chord & BTN.jump ? s.jumpAge : 0);
  return chord !== 0 && late <= SYSTEM.input.chord;
}

export const createInput = (): InputState => ({
  x: 0, y: 0, btn: 0, prev: 0, prevX: 0, prevY: 0, tapX: 0, tapY: 0, tapAge: 99, downAge: 99, jumpAge: 99, shotAge: 99, meleeAge: 99,
  shotHold: 0, meleeHold: 0, cmd: CMD.none, cmdAge: 99, cmdX: 0, cmdY: 0, cmdRest: 0,
  pent: 0, next: CMD.none, nextX: 0, nextY: 0, nextRest: 0, leanAge: 99, rest: 0, still: 0, searchHit: 0, orderHit: 0, jumpEdge: 0,
});

const BLOWS = [CMD.main, CMD.sub, CMD.melee, CMD.chargeShot, CMD.chargeMelee, CMD.guard] as const;
const AFTER: Partial<Record<Cmd, ReadonlySet<Cmd>>> = {
  [CMD.step]: new Set([...BLOWS, CMD.spShot, CMD.spMelee, CMD.jump, CMD.dash]),
  [CMD.dash]: new Set([...BLOWS, CMD.spShot, CMD.spMelee]),
  [CMD.jump]: new Set(BLOWS),
};

const LEANT: ReadonlySet<Cmd> = new Set([CMD.sub, CMD.spShot, CMD.spMelee, CMD.melee]);
const leans = (x: number, y: number): boolean => x !== 0 || y !== 0;
const mashes = (s: InputState, cmd: Cmd, was: Cmd, x: number, y: number): boolean => cmd === was && LEANT.has(cmd) && leans(x, y) && !leans(s.x, s.y) && s.leanAge <= SYSTEM.input.leanBuffer;

function stamp(s: InputState, cmd: Cmd): void {
  if (LEANT.has(cmd) && leans(s.x, s.y)) s.leanAge = 0;
}

function queue(s: InputState, cmd: Cmd): void {
  if (mashes(s, cmd, s.next, s.nextX, s.nextY)) return;
  stamp(s, cmd);
  s.next = cmd;
  s.nextX = s.x;
  s.nextY = s.y;
  s.nextRest = s.rest;
}

function put(s: InputState, cmd: Cmd): void {
  if ((s.pent && AFTER[s.cmd]?.has(cmd)) || mashes(s, cmd, s.cmd, s.cmdX, s.cmdY)) return queue(s, cmd);
  stamp(s, cmd);
  s.cmd = cmd;
  s.cmdAge = 0;
  s.cmdX = s.x;
  s.cmdY = s.y;
  s.cmdRest = s.rest;
  s.next = CMD.none;
}

export function pass(s: InputState): void {
  if (s.next === CMD.none) return;
  s.cmd = s.next;
  s.cmdAge = 0;
  s.cmdX = s.nextX;
  s.cmdY = s.nextY;
  s.cmdRest = s.nextRest;
  s.next = CMD.none;
}

function charge(s: InputState, hold: number, button: number, full: number, cmd: Cmd, frozen: boolean, halted: boolean): number {
  if (!full) return 0;
  if (s.btn & button) return frozen || halted ? hold : Math.min(full, hold + 1);
  if (s.prev & button && hold >= full) {
    put(s, cmd);
    return 0;
  }
  return halted ? hold : Math.max(0, hold - SYSTEM.charge.drain);
}

const FACE = BTN.shot | BTN.melee | BTN.jump;
const allWithin = (s: InputState, frames: number): boolean => (s.btn & FACE) === FACE && Math.max(s.shotAge, s.meleeAge, s.jumpAge) <= frames;

export function readInput(s: InputState, word: number, chargeShot: number, chargeMelee: number, frozen = false, morphs = false, stuck = false, burstReady = false, stopped = false, halted = false): void {
  const p = unpackPad(word);
  s.prev = s.btn;
  s.prevX = s.x;
  s.prevY = s.y;
  s.x = p.x;
  s.y = p.y;
  s.btn = p.btn;
  s.pent = stuck || stopped ? 2 : Math.max(0, s.pent - 1);
  if (!stopped && (!stuck || s.cmdAge > 0)) s.cmdAge = Math.min(99, s.cmdAge + 1);
  s.rest = s.x || s.y ? Math.min(99, s.rest + 1) : 0;
  s.still = s.rest ? 0 : Math.min(99, s.still + 1);
  if (s.cmdAge > SYSTEM.input.buffer) {
    s.cmd = CMD.none;
    pass(s);
  }
  s.tapAge = Math.min(99, s.tapAge + 1);
  s.downAge = Math.min(99, s.downAge + 1);
  s.jumpAge = Math.min(99, s.jumpAge + 1);
  s.shotAge = Math.min(99, s.shotAge + 1);
  s.meleeAge = Math.min(99, s.meleeAge + 1);
  s.leanAge = Math.min(99, s.leanAge + 1);
  const press = s.btn & ~s.prev;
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
  if (moved && s.x === 0 && s.y === 1 && s.downAge <= SYSTEM.input.guardWindow) put(s, CMD.guard);
  else if (stepped) put(s, morphs && s.btn & s.prev & BTN.jump ? CMD.morph : CMD.step);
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

  if (press & BTN.burst || (face && allWithin(s, burstReady ? SYSTEM.input.burst : near))) put(s, CMD.burst);
  else if (press & BTN.sub || (face && a && b)) put(s, CMD.sub);
  else if (press & BTN.spShot || (face && a && c)) put(s, CMD.spShot);
  else if (press & BTN.spMelee || (face && b && c)) put(s, CMD.spMelee);
  else if (press & BTN.jump) {
    const dash = wasJump <= SYSTEM.input.doubleTap || (s.pent > 0 && (s.cmd === CMD.dash || s.next === CMD.dash));
    if (dash) s.jumpAge = 50;
    if (stepped) {
      put(s, CMD.step);
      queue(s, CMD.jump);
    } else put(s, dash ? CMD.dash : CMD.jump);
  }
  else if (press & BTN.melee) put(s, CMD.melee);
  else if (press & BTN.shot) put(s, CMD.main);

  s.shotHold = charge(s, s.shotHold, BTN.shot, chargeShot, CMD.chargeShot, frozen, halted);
  s.meleeHold = charge(s, s.meleeHold, BTN.melee, chargeMelee, CMD.chargeMelee, frozen, halted);
}
