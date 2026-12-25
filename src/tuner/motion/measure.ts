import { ST, bySlot, groundAt, type Fighter } from "#/sim/index.ts";
import { rig } from "#/trials/index.ts";
import { STAGES, SYSTEM } from "#/tuning/index.ts";

export interface Slip {
  speeds: number[];
  frames: number;
  step: number;
  total: number;
}
export interface Still {
  st: number;
  at: readonly [right: number, ahead: number];
  x: number;
  y: number;
  v: number;
  way: number;
  yaw: number;
  boost: number;
}

export type Site = readonly [x: number, z: number, tx: number, tz: number];
export interface Setting {
  before?: string;
  site?: Site;
  mode?: number;
  from?: number;
}

export const HIGH = "5C*40 5*3";
export const DASH = "6C 6 6C 6*10";
export const WALL: Site = [120, -60, 120, -400];
const speed = (f: Fighter): number => Math.hypot(f.vx, f.vz);
export const until = (f: readonly Still[], st: number): number => f.findIndex((q) => q.st === st);
export const since = (f: readonly Still[], st: number): Still[] =>
  f.slice(Math.max(0, until(f, st)));
export const left = (f: readonly Still[], st: number): number =>
  f.findIndex((q, i) => i > 0 && f[i - 1]!.st === st && q.st !== st);

function alone(
  machine: number,
  { before = "", site, mode = 0, from = 0 }: Setting,
): { me: Fighter; play: (s: string, watch?: () => void) => void } {
  const r = rig([machine, null, 0, null], { dist: 900 });
  const [me, foe] = [bySlot(r.w, 0)!, bySlot(r.w, 2)!];
  me.mode = mode;
  if (from) Object.assign(me, { y: from, grounded: 0, state: ST.fall });
  if (site) {
    const [x, z, tx, tz] = site;
    r.w.stage = STAGES[0]!;
    Object.assign(me, { x, z, y: groundAt(r.w.stage, x, z, 0), yaw: Math.atan2(tx - x, tz - z) });
    Object.assign(foe, { x: tx, z: tz, y: groundAt(r.w.stage, tx, tz, 0) });
  }
  if (before) r.play([before]);
  return { me, play: (s, watch) => r.play([s], 0, watch) };
}

export function gap(machine: number, script: string, mode = 0): number {
  const r = rig([machine, null, 0, null], { dist: 900 });
  bySlot(r.w, 0)!.mode = mode;
  r.play([script]);
  const [first, second] = r.log.filter((e) => e.t === "step" && e.a === 0).map((e) => e.f);
  return (second ?? Infinity) - first!;
}

export function slip(machine: number, held: boolean, scene: Setting = {}): Slip {
  const { me, play } = alone(machine, scene);
  const [x, z] = [me.x, me.z];
  const far = (): number => Math.hypot(me.x - x, me.z - z);
  const out: Slip = { speeds: [], frames: 0, step: 0, total: 0 };
  let on = false;
  let over = false;
  let still = false;
  let was = me.state;
  play("6 5 6");
  const tick = (): void => {
    on ||= me.state === ST.step;
    const stepping = me.state === ST.step || was === ST.step;
    was = me.state;
    if (!on || over) return;
    if (!still) out.speeds.push(speed(me));
    if (stepping) {
      out.frames++;
      out.step = far();
    }
    out.total = far();
    still = !stepping && speed(me) < 0.05;
    over = still || me.state === ST.land;
  };
  if (me.state === ST.step) tick();
  for (let i = 0; i < 260 && !over; i++)
    play(held && (!on || me.state === ST.step) ? "6" : "5", tick);
  return out;
}

export function film(machine: number, script: string, hold: string, scene: Setting = {}): Still[] {
  const { me, play } = alone(machine, scene);
  const [x, z] = [me.x, me.z];
  const out: Still[] = [];
  let air = false;
  let over = false;
  const tick = (): void => {
    if (over) return;
    out.push({
      st: me.state,
      at: [me.x - x, z - me.z],
      x: Math.hypot(me.x - x, me.z - z),
      y: me.y,
      v: speed(me),
      way: Math.atan2(me.vx, me.vz),
      yaw: me.yaw,
      boost: me.boost / SYSTEM.boostMax,
    });
    air ||= !me.grounded;
    over = air && me.state === ST.ground;
  };
  play(script, tick);
  for (let i = 0; i < 420 && !over; i++) play(me.state === ST.land ? "5" : hold, tick);
  return out;
}
