import { SYSTEM, type ActionDef } from "../tuning.ts";
import { rebound } from "./fighter.ts";
import { applyHit, braced, endAction, setState, type Hit } from "./hit.ts";
import { bearing, goalAt, launch } from "./shots.ts";
import { ST, type Fighter, type World, spec } from "./state.ts";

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

export function resolveHits(w: World, hits: Hit[]): void {
  for (const h of hits) {
    const { victim: v, attacker: a } = h;
    const r = applyHit(w, h);
    if (r === "guard" && h.melee && !h.remote) rebuff(h);
    if (r === "counter" && spec(v).counterBack) strikeBack(v, a, spec(v).counterBack!);
    if (r === "deflect" && !h.melee) {
      part(w, h);
      if (braced(v) && spec(v).counterShot) rebound(w, v, spec(v).counterShot!);
    }
    if (r !== "hit") continue;
    if (h.shot > a.actSent && a.act?.id === h.source && !a.act.blow) a.mHits++;
    if (h.melee && !h.remote) a.stop = Math.max(a.stop, h.heavy ? R.heavyHitstop : R.hitstop);
  }
}
