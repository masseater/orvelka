import { len2, wrap } from "#/math.ts";
import { rebound } from "#/sim/action/index.ts";
import { applyHit, braced, suffer, type Hit } from "#/sim/hit/index.ts";
import { bearing, goalAt, inbound, launch } from "#/sim/shots/index.ts";
import { SYSTEM, type ActionDef, type MoveKey } from "#/tuning/index.ts";
import { moveKey } from "./cancel.ts";
import { alive, endAction, setState, usesSuper } from "./condition.ts";
import { regainAmmo } from "./magazine.ts";
import { ST, emit, meleeOf, spec, stageOf, type Fighter, type World } from "./state.ts";

function rebuff(h: Hit): void {
  const a = h.attacker;
  endAction(a);
  setState(a, ST.recoil, SYSTEM.react.guardRecoil);
  a.vx = -h.dirX * SYSTEM.react.guardRebound;
  a.vz = -h.dirZ * SYSTEM.react.guardRebound;
}

function strikeBack(v: Fighter, foe: Fighter, a: ActionDef): void {
  endAction(foe);
  suffer(foe, "hardStagger");
  foe.vx = 0;
  foe.vy = 0;
  foe.vz = 0;
  endAction(v);
  setState(v, ST.act);
  v.action = a;
  v.tracking = 1;
  v.redLock = 1;
  v.moveTarget = foe.slot;
  v.yaw = bearing(v, foe);
  v.invincibleLeft = Math.max(v.invincibleLeft, SYSTEM.react.counterInvincible);
  v.hitstop = SYSTEM.react.counterStop;
}

function splitWave(w: World, h: Hit): void {
  const v = h.victim;
  const wave = v.action?.barrier?.split;
  if (!wave || v.rounds >= SYSTEM.shot.split.most) return;
  v.rounds++;
  const other = w.fighters.find((o) => o.team !== v.team && o.slot !== v.moveTarget && alive(o));
  const to = other && (wrap(bearing(v, other) - v.yaw) < 0 ? -1 : 1);
  for (const side of [-1, 1]) {
    const half = launch(
      w,
      v,
      wave,
      [h.x, h.y, h.z],
      v.yaw,
      side * SYSTEM.shot.split.yaw,
      0,
      v.action!.id,
      1,
      goalAt(-1, undefined, false),
    );
    if (side === to) Object.assign(half, { target: other!.slot, tracking: 1 });
  }
}

function fired(a: Fighter): string | undefined {
  if (a.action) return a.action.blow ? undefined : a.action.id;
  const s = stageOf(a);
  return s?.spawns && !s.reach ? meleeOf(a)!.id : undefined;
}

function leavesToSuper(w: World, hits: Hit[], { attacker: a, victim: v, source }: Hit): boolean {
  const { id } = spec(a).actions.super;
  if (source === id) return false;
  if (usesSuper(a) && a.moveTarget === v.slot) return true;
  const lands = hits.some((h) => h.source === id && h.attacker === a && h.victim === v);
  return lands || inbound(w, a.slot, id, v);
}

export function resolveHits(w: World, hits: Hit[]): void {
  const blows: Hit[] = [];
  for (const h of hits) {
    const { victim: v, attacker: a } = h;
    const r = applyHit(w, leavesToSuper(w, hits, h) ? { ...h, fells: "never" } : h);
    if (r === "guard" && h.melee && !h.remote) rebuff(h);
    if (r === "counter" && spec(v).counterBack) strikeBack(v, a, spec(v).counterBack!);
    if (r === "deflect" && !h.melee) {
      splitWave(w, h);
      if (braced(v) && spec(v).counterShot) rebound(w, v, spec(v).counterShot!);
    }
    if (a.team === v.team) continue;
    if (r === "guard" || r === "deflect" || r === "counter") regainAmmo(v, "block");
    if (r !== "hit") continue;
    if (h.shot > a.idsBeforeMove && fired(a) === h.source) a.hitsLanded++;
    if (!h.melee) continue;
    if (h.remote) {
      if (meleeOf(a)?.id === h.source && len2(v.x - a.x, v.z - a.z) < SYSTEM.react.stop.near)
        a.hitstop = Math.max(a.hitstop, Math.round((h.stop ?? 0) * SYSTEM.react.stop.afar));
      continue;
    }
    if (a.meleeKey && a.hitsLanded === 1 && !blows.some((q) => q.attacker === a))
      regainAmmo(a, moveKey(a) as MoveKey);
    a.hitstop = Math.max(a.hitstop, h.stop ?? 0);
    const met = blows.find((q) => q.attacker === v && q.victim === a);
    if (met)
      emit(w, "clash", met.attacker, 0, met.source, a.slot, {
        x: (h.x + met.x) / 2,
        y: (h.y + met.y) / 2,
        z: (h.z + met.z) / 2,
      });
    blows.push(h);
  }
}
