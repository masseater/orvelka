import type { Playing } from "#/motion/index.ts";
import {
  ST,
  bySlot,
  groundAt,
  segmentHit,
  type Fighter,
  type SimEvent,
  type World,
} from "#/sim/index.ts";

export interface Ruin {
  slot: number;
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  vy: number;
  yaw: number;
  by: number;
  flying: boolean;
  gone: boolean;
}

const FALL = 9;
const AHEAD = 6;

export const told = (
  t: SimEvent["t"],
  { slot, x, y, z }: { slot: number; x: number; y: number; z: number },
): SimEvent => ({ t, a: slot, b: -1, x, y, z, v: 0, s: "" });

export function ruinOf(w: World, e: SimEvent): Ruin {
  const f = bySlot(w, e.a)!;
  const hit = w.events.findLast((q) => q.t === "hit" && q.a === e.a);
  const by = bySlot(w, hit?.b ?? e.b);
  const [dx, dz] = by && by !== f ? [f.x - by.x, f.z - by.z] : [-Math.sin(f.yaw), -Math.cos(f.yaw)];
  const far = Math.hypot(dx, dz) || 1;
  const flying = f.y - groundAt(w.stage, f.x, f.z, f.y + 2) > 3;
  return {
    slot: f.slot,
    x: f.x,
    y: f.y,
    z: f.z,
    dx: dx / far,
    dz: dz / far,
    vy: flying ? 0.5 : 0,
    yaw: f.yaw,
    by: by && by.team !== f.team && by.state !== ST.dead ? by.slot : -1,
    flying,
    gone: false,
  };
}

const crashing = (r: Ruin): SimEvent => told("kill", { ...r, y: r.y + (r.flying ? 5 : 7) });

function shove({ stage }: World, r: Ruin, steps: number): [number, number] {
  const push = steps ? (r.flying ? 0.8 : 1.1 * 0.88 ** steps) : 0;
  const [x, y, z] = [r.x + r.dx * AHEAD, r.y + 8, r.z + r.dz * AHEAD];
  if (r.gone || segmentHit(stage, r.x, y, r.z, x, y, z) >= 0) return [0, 0];
  return [r.dx * push, r.dz * push];
}

function drop({ stage }: World, r: Ruin, steps: number): SimEvent[] {
  if (r.gone) return [];
  const floor = groundAt(stage, r.x, r.z, r.y + 3);
  if (!r.flying) {
    r.y = floor;
    return [];
  }
  if (steps) r.vy -= 0.048;
  r.y = Math.max(floor, r.y + (steps ? r.vy : 0));
  if (r.y > floor) return [];
  Object.assign(r, { flying: false, vy: -1 });
  return [told("down", r)];
}

export const lain = (r: Ruin): boolean => !r.flying && r.vy < 0;

const stateOf = (r: Ruin, steps: number): Fighter["state"] => {
  if (r.gone) return ST.dead;
  if (r.flying) return ST.knock;
  if (lain(r)) return ST.down;
  return steps < FALL ? ST.stagger : ST.ground;
};

export function sink(
  w: World,
  f: Fighter,
  r: Ruin,
  steps: number,
  crash: boolean,
): { body: Fighter; events: SimEvent[]; play: Playing | null } {
  const events: SimEvent[] = [];
  if (crash && !r.gone) {
    r.gone = true;
    events.push(crashing(r));
  }
  const [vx, vz] = shove(w, r, steps);
  r.x += vx;
  r.z += vz;
  events.push(...drop(w, r, steps));
  const state = stateOf(r, steps);
  const kneels = !r.flying && r.vy >= 0 && steps >= FALL;
  return {
    events,
    play: kneels ? { name: "fall", t: steps - FALL } : null,
    body: {
      ...f,
      x: r.x,
      y: r.y,
      z: r.z,
      vx,
      vz,
      vy: r.flying ? r.vy : 0,
      yaw: r.yaw,
      state,
      stateFrame: steps,
      stateLength: r.flying || lain(r) ? 200 : 46,
      grounded: r.flying ? 0 : 1,
      target: -1,
      hp: 1,
      action: null,
      meleeKey: "",
      hitstop: 0,
      burstLeft: 0,
    },
  };
}
