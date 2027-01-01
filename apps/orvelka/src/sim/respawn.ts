import { PI, TAU, clamp, cos, len2, sin } from "#/math.ts";
import { breakStand, gainEx, onLastStand, toss } from "#/sim/hit/index.ts";
import { REACTIONS, SYSTEM } from "#/tuning/index.ts";
import { dismissAll } from "./assist.ts";
import { alive, endAction, setState } from "./condition.ts";
import { loadAmmo } from "./magazine.ts";
import { groundAt } from "./stage.ts";
import { ST, allyOf, bySlot, emit, spec, type Fighter, type World } from "./state.ts";

export const holdsOut = (w: World, f: Fighter): boolean =>
  spec(f).rally !== undefined && !f.rallied && onLastStand(w, f);

export function rally(w: World, f: Fighter): void {
  const { hp } = spec(f).rally!;
  f.rallied = 1;
  f.hp = hp;
  endAction(f);
  toss(w, f, "forced", 0, REACTIONS.forced.launch[1], 0);
  f.yellowLock = 1;
  emit(w, "rally", f, hp, "", f.lastHitBy);
}

export function kill(w: World, slot: number): void {
  const f = bySlot(w, slot)!;
  const m = spec(f);
  const wasBurst = f.burstLeft > 0;
  emit(w, "kill", f, m.cost, "", f.lastHitBy);
  const by = bySlot(w, f.lastHitBy);
  if (by && by !== f) by.kills++;
  f.deaths++;
  f.burstLeft = 0;
  if (!wasBurst) gainEx(w, f, SYSTEM.ex.ownDeath);
  const mate = allyOf(w, f);
  if (mate) gainEx(w, mate, SYSTEM.ex.allyDeath);
  breakStand(f);
  endAction(f);
  dismissAll(w, slot, "lost");
  setState(f, ST.dead, SYSTEM.react.respawnFrames);
  f.hp = 0;
  f.vx = 0;
  f.vy = 0;
  f.vz = 0;
  f.kickX = 0;
  f.kickZ = 0;
  f.hitstop = 0;
  w.gauge[f.team as 0 | 1] = Math.max(0, w.gauge[f.team as 0 | 1] - m.cost);
}

function haven(w: World, f: Fighter): [number, number] {
  const mate = allyOf(w, f);
  const foes = w.fighters.filter((o) => o.team !== f.team && alive(o));
  const helped = mate !== undefined && alive(mate);
  const anchor = helped ? mate : foes[0];
  if (!anchor) return [w.stage.spawns[f.slot]![0], w.stage.spawns[f.slot]![1]];
  const lim = w.stage.half - SYSTEM.respawn.edge;
  let best = -1e9;
  let at: [number, number] = [0, 0];
  for (let k = 0; k < SYSTEM.respawn.ways; k++) {
    const a = (k / SYSTEM.respawn.ways) * TAU + (f.team ? PI : 0);
    const x = clamp(
      anchor.x + sin(a) * (helped ? SYSTEM.respawn.apart : SYSTEM.respawn.alone),
      -lim,
      lim,
    );
    const z = clamp(
      anchor.z + cos(a) * (helped ? SYSTEM.respawn.apart : SYSTEM.respawn.alone),
      -lim,
      lim,
    );
    if (groundAt(w.stage, x, z, SYSTEM.respawn.height) > SYSTEM.respawn.roof) continue;
    const score =
      foes.reduce((n, o) => Math.min(n, len2(x - o.x, z - o.z)), SYSTEM.respawn.safe) -
      len2(x, z) * SYSTEM.respawn.center;
    if (score <= best) continue;
    best = score;
    at = [x, z];
  }
  return at;
}

export function respawn(w: World, slot: number): void {
  const f = bySlot(w, slot)!;
  const m = spec(f);
  const left = w.gauge[f.team as 0 | 1];
  [f.x, f.z] = haven(w, f);
  f.y = SYSTEM.respawn.height;
  f.vx = 0;
  f.vz = 0;
  f.vy = -SYSTEM.respawn.fall;
  f.hp = Math.ceil(m.hp * Math.min(1, left / m.cost) - 1e-9);
  f.boost = SYSTEM.boostMax;
  f.correction = 0;
  f.comboDamage = 0;
  f.downValue = 0;
  f.yellowLock = 0;
  f.reaction = "";
  f.flinch = 0;
  f.grounded = 0;
  f.mode = 0;
  f.modeLeft = 0;
  f.fold = 0;
  f.skipsLeft = m.skip?.times ?? 0;
  f.slowLeft = 0;
  loadAmmo(f, true);
  setState(f, ST.enter);
  emit(w, "spawn", f, left < m.cost ? 1 : 0);
}
