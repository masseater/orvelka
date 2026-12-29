import {
  CARDS,
  SYSTEM,
  finishes,
  forkAt,
  forksOf,
  trunk,
  type ActionDef,
  type Button,
  type CutKey,
  type Cuts,
  type Escape,
  type Fork,
  type Lever,
  type MoveKey,
  type When,
} from "#/tuning/index.ts";
import { fixed, restingFrom } from "./condition.ts";
import { ST, burstOf, meleeOf, spec, type Fighter } from "./state.ts";
import { closes, firesAt, missed, reached } from "./timing.ts";

export function moveKey(f: Fighter): string {
  const def = f.action ?? meleeOf(f);
  return def ? CARDS.get(def.id)!.key : "";
}

const lastMove = (f: Fighter): { last: ActionDef | null; from: string } => {
  const last = f.action ?? restingFrom(f);
  return { last, from: last ? CARDS.get(last.id)!.key : moveKey(f) };
};

export const leverOf = (x: number, y: number): Lever | undefined =>
  x !== 0 ? "side" : y > 0 ? "fore" : y < 0 ? "back" : undefined;

function routeHolds(f: Fighter, to: MoveKey | Escape, holds: (when: When) => boolean): boolean {
  const { last: a, from } = lastMove(f);
  if (to === from && a?.inRow !== undefined && f.timesInRow >= a.inRow) return false;
  const root = a && finishes(CARDS.get(a.id)!) ? from : trunk(from);
  let some = false;
  for (const [key, when, list, mode] of spec(f).routes) {
    if (key !== from && key !== root) continue;
    if (mode !== undefined && mode !== f.mode) continue;
    if (!list.some((k) => k === to || k === trunk(to))) continue;
    if (when === "never") return false;
    some ||= holds(when);
  }
  return some;
}
export const routeOpen = (f: Fighter, to: MoveKey | Escape): boolean =>
  routeHolds(f, to, (when) => reached(f, when));
export const routeLive = (f: Fighter, to: MoveKey | Escape): boolean =>
  routeHolds(
    f,
    to,
    (when) => (when !== "hit" && when !== "last") || (!missed(f) && (when === "hit" || closes(f))),
  );

export function cancelRate(f: Fighter, to: string): number {
  const { from } = lastMove(f);
  if (!from) return 1;
  if (from === to) return f.cancelRate;
  const own = spec(f).rates?.find(
    ([a, b]) => (a === from || a === trunk(from)) && (b === to || b === trunk(to)),
  );
  return own?.[2] ?? SYSTEM.damage.cancelRate;
}

export function burstRouteOpen(f: Fighter, press: string): boolean {
  const b = burstOf(f);
  if (!b || (!restingFrom(f) && (f.action?.weapon !== "shot" || f.moveFrame < firesAt(f.action))))
    return false;
  return press === "melee"
    ? b.shotToMelee
    : b.shotChain && (press === "main" || press === "sub" || press === "spShot");
}

function cutKeysOf(f: Fighter): CutKey[] {
  if (f.state === ST.land) return ["land"];
  if (f.state === ST.getUp) return f.rainbow ? ["popUp"] : [];
  if (f.state === ST.guard) return ["guard"];
  if (f.state === ST.ukemi) return ["ukemi"];
  const { last: a, from: key } = lastMove(f);
  return [key, trunk(key), a?.assist ? "assist" : (a?.weapon ?? "melee")] as CutKey[];
}

export function cutOpen(f: Fighter, a: ActionDef): boolean {
  if (fixed(f)) return false;
  const rule: Cuts = { ...SYSTEM.charge.cuts, ...a.cuts };
  for (const k of cutKeysOf(f)) {
    const when = rule[k];
    if (when !== undefined) return reached(f, when);
  }
  return false;
}

export function forksNow(f: Fighter): readonly Fork[] {
  const d = meleeOf(f);
  return forksOf(f.machine, moveKey(f)).filter(
    (b) =>
      (b.mode === undefined || b.mode === f.mode) &&
      (!b.burst || f.burstLeft > 0) &&
      (!d || forkAt(d, b, f.meleeStage)),
  );
}

export function forkFor(f: Fighter, press: Button, x: number, y: number): Fork | undefined {
  const list = forksNow(f).filter((b) => b.press === press);
  const lean = leverOf(x, y);
  return (lean && list.find((b) => b.lever === lean)) || list.find((b) => !b.lever);
}

export function forkLive(f: Fighter, b: Fork): boolean {
  return (
    (b.until === undefined || f.moveFrame <= b.until) && ((b.when ?? "hit") !== "hit" || !missed(f))
  );
}

export function forkOpen(f: Fighter, b: Fork): boolean {
  return (b.until === undefined || f.moveFrame <= b.until) && reached(f, b.when ?? "hit");
}
