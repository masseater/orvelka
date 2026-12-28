import { ST, ammoSlot, routeOpen, type Fighter } from "#/sim/index.ts";
import { MACHINES, actionsOf, type ActionDef, type MoveCard } from "#/tuning/index.ts";
import { cloneRig, parse, press, rig, type Rig } from "#/trials/index.ts";
import { cardsOf } from "./pairs.ts";

const IDLE = parse("5")[0]!;
const HIGH = 40;
const DEEP = 9;
export interface Cling {
  frames: number;
  way: string[];
}
const settle = (r: Rig): number => {
  const q = cloneRig(r);
  const me = q.w.fighters[0]!;
  for (let i = 0; i < 400; i++) {
    if (me.state === ST.ground && !me.action) return q.w.frame;
    q.step([IDLE]);
  }
  return q.w.frame;
};
function begin(r: Rig, c: MoveCard, from: boolean): boolean {
  const me = r.w.fighters[0]!;
  const tap = parse(press(c.key))[0]!;
  const was = me.action;
  for (let i = 0; i < 90; i++) {
    if (me.state === ST.land || me.state === ST.ground) return false;
    const ripe = !from || routeOpen(me, c.key as never);
    r.step([ripe && i % 2 ? tap : IDLE]);
    if (me.action && me.action !== was && me.action.id === c.def.id) return true;
    if (from && !me.action) return false;
  }
  return false;
}
export function cling(
  machine: number,
  only?: (a: MoveCard, b: MoveCard) => boolean,
): { idle: number; best: Cling } {
  const m = MACHINES[machine]!;
  const r = rig([machine, null, 0, null], { dist: 100 });
  const me: Fighter = r.w.fighters[0]!;
  me.ammo = actionsOf(m).map((a) => a?.ammo?.max ?? 0);
  Object.assign(me, { y: HIGH, grounded: 0, state: ST.fall, vy: 0, boost: 0 });
  const idle = settle(r);
  let best: Cling = { frames: idle, way: [] };
  const cards = cardsOf(machine).filter((c) => !c.weapon.startsWith("charge"));
  const deep = (now: Rig, last: MoveCard | undefined, way: string[]): void => {
    if (way.length >= DEEP) return;
    for (const c of cards) {
      const f = now.w.fighters[0]!;
      if (c.mode >= 0 && c.mode !== f.mode) continue;
      if (
        f.ammo[ammoSlot(c.def as ActionDef)]! < 1 &&
        actionsOf(m)[ammoSlot(c.def as ActionDef)]?.ammo
      )
        continue;
      if ((c.def as ActionDef).cost && (c.def as ActionDef).weapon === "special") continue;
      if (last && only && !only(last, c)) continue;
      const q = cloneRig(now);
      if (!begin(q, c, !!last)) continue;
      const frames = settle(q);
      const next = [...way, c.def.label];
      if (frames > best.frames) best = { frames, way: next };
      if ((c.def as ActionDef).move === "stop") deep(q, c, next);
    }
  };
  deep(r, undefined, []);
  return { idle, best };
}
