import { SYSTEM, type ActionDef, type HitKind, type MoveKey } from "../tuning.ts";
import { rebound } from "./fighter.ts";
import { applyHit, bladed, braced, endAction, setState, stopOf, type Hit } from "./hit.ts";
import { missed, moveKey } from "./cancel.ts";
import { regain } from "./magazine.ts";
import { bearing, goalAt, launch, looming } from "./shots.ts";
import { ST, type Fighter, type World, alive, emit, isReacting, meleeOf, spec, stageOf } from "./state.ts";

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

const SHOVES: ReadonlySet<HitKind> = new Set(["knock", "hard", "bounce", "pull"]);

function carving(f: Fighter, v: Fighter): boolean {
  const s = stageOf(f);
  return s !== undefined && f.mark === v.slot && !missed(f) && f.mStage + f.mHits > 0 && (f.mStage + 1 < meleeOf(f)!.stages.length || f.mHits < (s.hits ?? 1));
}

function crowning(w: World, f: Fighter, v: Fighter): boolean {
  const { id, blow } = spec(f).actions.super;
  return (blow && f.act?.id === id && f.mark === v.slot && f.mHits < (blow.hits ?? 1) && f.af < blow.start + blow.active) || looming(w, f, v, id);
}

const claims = (f: Fighter, v: Fighter): boolean => v.claim === f.slot && v.claimLeft > 0 && alive(f) && !isReacting(f);

function shared(w: World, h: Hit): boolean {
  const { victim: v, attacker: a } = h;
  const peak = h.source === spec(a).actions.super.id;
  const thrown = !peak && !bladed(h);
  return w.fighters.some((f) => f.team === a.team && (((f !== a || !peak) && crowning(w, f, v)) || (thrown && (carving(f, v) || (f !== a && claims(f, v))))));
}

export function resolveHits(w: World, hits: Hit[]): void {
  const blows: Hit[] = [];
  for (const h of hits) {
    const { victim: v, attacker: a } = h;
    if (shared(w, h)) Object.assign(h, { fells: "never", hit: SHOVES.has(h.hit) ? "stagger" : h.hit, push: 0, lift: 0 });
    const r = applyHit(w, h);
    if (r === "guard" && h.melee && !h.remote) rebuff(h);
    if (r === "counter" && spec(v).counterBack) strikeBack(v, a, spec(v).counterBack!);
    if (r === "deflect" && !h.melee) {
      part(w, h);
      if (braced(v) && spec(v).counterShot) rebound(w, v, spec(v).counterShot!);
    }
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
