import { CMD, SYSTEM, type Cmd } from "#/tuning/index.ts";

export interface Ask {
  readonly cmd: Cmd;
  readonly x: number;
  readonly y: number;
  readonly leverHeld: number;
  readonly rootX: number;
}

export interface Asks {
  ask: Ask;
  askAge: number;
  askHeld: number;
  next: Ask;
  nextHeld: number;
}

export const NOTHING: Ask = { cmd: CMD.none, x: 0, y: 0, leverHeld: 0, rootX: 0 };
export const SPENT = 99;
const PAST_GRACE = SPENT - 1;

export const older = (age: number, most = SPENT): number => Math.min(most, age + 1);
export const inGrace = (s: Asks): boolean => s.askAge <= SYSTEM.input.buffer;

export type Verdict = "done" | "pinned" | "bound" | "blocked" | "refused" | "void";

function giveWay(s: Asks): boolean {
  if (s.next.cmd === CMD.none) return false;
  s.ask = s.next;
  s.askAge = 0;
  s.askHeld = s.nextHeld;
  s.next = NOTHING;
  return true;
}

function drop(s: Asks): void {
  s.ask = NOTHING;
  giveWay(s);
}

export function fulfil(s: Asks): void {
  s.ask = { ...s.ask, cmd: CMD.none };
  s.askAge = SPENT;
}

export function keepOnlyWhileHeld(s: Asks): void {
  if (s.ask.cmd !== CMD.none) s.askAge = PAST_GRACE;
}

export function askWhileHeld(s: Asks, ask: Ask): void {
  s.ask = ask;
  s.askAge = PAST_GRACE;
  s.askHeld = 1;
}

export function settle(s: Asks, verdict: Verdict): void {
  switch (verdict) {
    case "done":
      return fulfil(s);
    case "pinned":
      s.askAge = 0;
      return;
    case "bound":
      return;
    case "blocked":
      giveWay(s);
      return;
    case "refused":
      if (!giveWay(s) && !inGrace(s)) s.ask = NOTHING;
      return;
    case "void":
      drop(s);
  }
}

export function age(s: Asks, holds: (ask: Ask) => boolean, stopped: boolean): void {
  s.askHeld = s.askHeld && holds(s.ask) ? 1 : 0;
  s.nextHeld = s.nextHeld && holds(s.next) ? 1 : 0;
  if (!stopped && s.askAge < SPENT) s.askAge = older(s.askAge, PAST_GRACE);
  if (!inGrace(s) && !s.askHeld) drop(s);
}
