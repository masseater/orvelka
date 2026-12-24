import { SYSTEM, type ActionDef, type MoveKey } from "../tuning.ts";
import { rebound } from "./fighter.ts";
import { applyHit, braced, endAction, setState, stopOf, type Hit } from "./hit.ts";
import { moveKey } from "./cancel.ts";
import { regain } from "./magazine.ts";
import { bearing, goalAt, inbound, launch } from "./shots.ts";
import { ST, type Fighter, type World, emit, meleeOf, spec, stageOf, usesSuper } from "./state.ts";

const R = SYSTEM.react;
const SPLIT = SYSTEM.shot.split;

function rebuff(h: Hit): void {
  const a = h.attacker;
  endAction(a);
  setState(a, ST.recoil, R.guardRecoil);
  a.vx = -h.dirX * R.guardRebound;
  a.vz = -h.dirZ * R.guardRebound;
}

function strikeBack(v: Fighter, foe: Fighter, a: ActionDef): void {
  endAction(foe);
  setState(foe, ST.stagger, R.counter);
  foe.vx = 0;
  foe.vy = 0;
  foe.vz = 0;
  endAction(v);
  setState(v, ST.act);
  v.act = a;
  v.actTrack = 1;
  v.red = 1;
  v.mark = foe.slot;
  v.yaw = bearing(v, foe);
  v.inv = Math.max(v.inv, R.counterInvincible);
  v.stop = R.counterStop;
}

function part(w: World, h: Hit): void {
  const v = h.victim;
  const wave = v.act?.barrier?.split;
  if (!wave || v.rounds >= SPLIT.most) return;
  v.rounds++;
  for (const side of [-1, 1]) launch(w, v, wave, [h.x, h.y, h.z], v.yaw, side * SPLIT.yaw, 0, v.act!.id, 1, goalAt(-1, undefined, false));
}

function fired(a: Fighter): string | undefined {
  if (a.act) return a.act.blow ? undefined : a.act.id;
  const s = stageOf(a);
  return s?.spawns && !s.reach ? meleeOf(a)!.id : undefined;
}

function leavesToSuper(w: World, { attacker: a, victim: v, source }: Hit): boolean {
  const { id } = spec(a).actions.super;
  return source !== id && ((usesSuper(a) && a.mark === v.slot) || inbound(w, a.slot, id, v));
}

export function resolveHits(w: World, hits: Hit[]): void {
  const blows: Hit[] = [];
  for (const h of hits) {
    const { victim: v, attacker: a } = h;
    const r = applyHit(w, leavesToSuper(w, h) ? { ...h, fells: "never" } : h);
    if (r === "guard" && h.melee && !h.remote) rebuff(h);
    if (r === "counter" && spec(v).counterBack) strikeBack(v, a, spec(v).counterBack!);
    if (r === "deflect" && !h.melee) {
      part(w, h);
      if (braced(v) && spec(v).counterShot) rebound(w, v, spec(v).counterShot!);
    }
    if (a.team === v.team) continue;
    if (r === "guard" || r === "deflect" || r === "counter") regain(v, "block");
    if (r !== "hit") continue;
    if (h.shot > a.actSent && fired(a) === h.source) a.mHits++;
    if (!h.melee || h.remote) continue;
    if (a.mk && a.mHits === 1 && !blows.some((q) => q.attacker === a)) regain(a, moveKey(a) as MoveKey);
    a.stop = Math.max(a.stop, stopOf(h));
    const met = blows.find((q) => q.attacker === v && q.victim === a);
    if (met) emit(w, "clash", met.attacker, 0, met.source, a.slot, { x: (h.x + met.x) / 2, y: (h.y + met.y) / 2, z: (h.z + met.z) / 2 });
    blows.push(h);
  }
}
