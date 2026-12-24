import { ST, type Fighter, type World } from "../../src/sim/state.ts";
import { rig } from "../../tests/drive.ts";

export interface Slip {
  speeds: number[];
  frames: number;
  step: number;
  total: number;
}
export interface Leap {
  far: number;
  after: number;
}

const HIGH = "5C*40 5*3";
const DASH = "6C 6 6C 6*10";
const speed = (f: Fighter): number => Math.hypot(f.vx, f.vz);

function alone(machine: number, before: string): { me: Fighter; w: World; play: (s: string, watch?: () => void) => void } {
  const r = rig([machine, null, 0, null], { dist: 900 });
  if (before) r.play([before]);
  return { me: r.w.fighters[0]!, w: r.w, play: (s, watch) => r.play([s], 0, watch) };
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

export function leap(machine: number, before: "ground" | "air", act: string, hold: string): Leap {
  const { me, play } = alone(machine, before === "air" ? `${HIGH} ${DASH}` : DASH);
  const [x, v] = [me.x, speed(me)];
  let down = false;
  let after = 0;
  let n = 0;
  const tick = (): void => {
    if (++n === 60) after = (speed(me) / v) * 100;
    down ||= me.st === ST.land;
  };
  play(act, tick);
  for (let i = 0; i < 300 && !(down && me.st !== ST.land); i++) play(down ? "5" : hold, tick);
  return { far: me.x - x, after };
}
