import { ST, type Fighter } from "../../src/sim/state.ts";
import { SYSTEM } from "../../src/tuning.ts";
import { rig } from "../../tests/drive.ts";

export interface Slip {
  speeds: number[];
  frames: number;
  step: number;
  total: number;
}
export interface Still {
  st: number;
  x: number;
  y: number;
  v: number;
  way: number;
  boost: number;
}

const HIGH = "5C*40 5*3";
const speed = (f: Fighter): number => Math.hypot(f.vx, f.vz);

function alone(machine: number, before: string): { me: Fighter; play: (s: string, watch?: () => void) => void } {
  const r = rig([machine, null, 0, null], { dist: 900 });
  if (before) r.play([before]);
  return { me: r.w.fighters[0]!, play: (s, watch) => r.play([s], 0, watch) };
}

export function slip(machine: number, held: boolean, high = false): Slip {
  const { me, play } = alone(machine, high ? HIGH : "");
  const [x, z] = [me.x, me.z];
  const far = (): number => Math.hypot(me.x - x, me.z - z);
  const out: Slip = { speeds: [], frames: 0, step: 0, total: 0 };
  let on = false;
  let over = false;
  let still = false;
  let was = me.st;
  play("6 5 6");
  const tick = (): void => {
    on ||= me.st === ST.step;
    const stepping = me.st === ST.step || was === ST.step;
    was = me.st;
    if (!on || over) return;
    if (!still) out.speeds.push(speed(me));
    if (stepping) {
      out.frames++;
      out.step = far();
    }
    out.total = far();
    still = !stepping && speed(me) < 0.05;
    over = still || me.st === ST.land;
  };
  if (me.st === ST.step) tick();
  for (let i = 0; i < 260 && !over; i++) play(held && (!on || me.st === ST.step) ? "6" : "5", tick);
  return out;
}

export function film(machine: number, script: string, hold: string, high = false): Still[] {
  const { me, play } = alone(machine, high ? HIGH : "");
  const [x, z] = [me.x, me.z];
  const out: Still[] = [];
  let air = false;
  let over = false;
  const tick = (): void => {
    if (over) return;
    out.push({ st: me.st, x: Math.hypot(me.x - x, me.z - z), y: me.y, v: speed(me), way: Math.atan2(me.vx, me.vz), boost: me.boost / SYSTEM.boostMax });
    air ||= !me.grounded;
    over = air && me.st === ST.ground;
  };
  play(script, tick);
  for (let i = 0; i < 420 && !over; i++) play(me.st === ST.land ? "5" : hold, tick);
  return out;
}
