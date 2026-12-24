import { groundAt } from "../sim/stage.ts";
import { ST, type SimEvent, type World, bySlot, spec } from "../sim/state.ts";
import { CLICK, type Playing } from "../view/shows.ts";
import { HERO, type Spot } from "./bout.ts";
import { ENTER } from "./edit.ts";
import type { Pose, Size } from "./lens.ts";

const KNEEL = 12;
const RAD = Math.PI / 180;
const descent = (s: number): number => (s > 0 ? 1.5 * s + 0.03 * s * s : 0);
const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const out = (x: number): number => 1 - (1 - clamp(x)) ** 3;
const smooth = (x: number): number => clamp(x) ** 2 * (3 - 2 * clamp(x));
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

export interface Act {
  play: Playing | null;
  cue: "drop" | "pose" | null;
}

function put(w: World, { x, z, yaw }: Spot, t: number, lift: number): SimEvent {
  const f = bySlot(w, HERO)!;
  const y = groundAt(w.stage, x, z, 60) + lift;
  w.frame++;
  w.events = [];
  Object.assign(f, { x, z, y, vx: 0, vy: 0, vz: 0, yaw, target: -1, grounded: lift > 0 ? 0 : 1, st: ST.ground, sf: t, sd: 0, act: null, mk: "", stop: 0 });
  return { t: "land", a: HERO, b: -1, x, y, z, v: 0, s: "" };
}

export const landing = (beat: number): number => Math.round(ENTER.land * beat);
const clickOf = (w: World): number => CLICK[spec(bySlot(w, HERO)!).id] ?? 40;

export function kneeling(w: World, beat: number): number {
  const click = clickOf(w);
  let k = 1;
  while (Math.round(k * beat) < click + KNEEL) k++;
  return Math.round(k * beat) - click;
}

export function arrive(w: World, spot: Spot, t: number, beat: number): Act {
  const s = landing(beat) - t;
  const down = put(w, spot, t, descent(s));
  const kneel = kneeling(w, beat);
  const f = bySlot(w, HERO)!;
  if (s > 0) Object.assign(f, { st: ST.enter, sf: Math.max(0, 60 - s), vy: -1.5 - 0.06 * s });
  else if (s > -kneel) Object.assign(f, { st: ST.land, sf: -s, sd: Math.max(38, kneel + 12) });
  if (!s) w.events.push(down);
  const at = -s - kneel;
  return { play: at >= 0 ? { name: "enter", t: at } : null, cue: s === 0 ? "drop" : at === clickOf(w) - 16 ? "pose" : null };
}

export function stay(w: World, spot: Spot, t: number): Act {
  put(w, spot, t, 0);
  return { play: { name: "win", t }, cue: null };
}

const round = ({ x, z }: Spot, floor: number, yaw: number, far: number, high: number, look: number, fov: number, shift = 0): Pose => {
  const [s, k] = [Math.sin(yaw), Math.cos(yaw)];
  const wide = Math.tan((fov * RAD) / 2) * (16 / 9) * far * shift;
  const [ox, oz] = [k * wide, -s * wide];
  return { eye: [x + s * far + ox, floor + high, z + k * far + oz], look: [x + ox, floor + look, z + oz], fov };
};

export function watchFall(w: World, spot: Spot, t: number, beat: number, side: number, { tall }: Size): Pose {
  const s = landing(beat) - t;
  const floor = groundAt(w.stage, spot.x, spot.z, 60);
  const k = out((t - landing(beat)) / 150);
  const far = mix(tall * 2.5, tall * 2.05, k);
  return round(spot, floor, spot.yaw + side * mix(0.5, 0.3, k), far, tall * 0.16, tall * 0.5 + Math.min(70, descent(s) * 0.92), 40, 0.4);
}

export function watchFace(w: World, spot: Spot, t: number, long: number, nth: number, side: number, { tall }: Size, head: readonly [number, number, number]): Pose {
  const k = smooth(t / long);
  const floor = groundAt(w.stage, spot.x, spot.z, 60);
  if (nth === 0) {
    const yaw = spot.yaw + side * mix(0.78, 0.6, k);
    const far = mix(14, 12.4, k);
    const [x, y, z] = head;
    return { eye: [x + Math.sin(yaw) * far, y + mix(-1.2, 0.6, k), z + Math.cos(yaw) * far], look: [x, y - 0.4, z], fov: 34 };
  }
  return round(spot, floor, spot.yaw - side * mix(0.62, 0.42, k), tall * 1.15, tall * 0.34, tall * mix(0.4, 0.82, out(t / long)), 36);
}

export function watchLast(w: World, spot: Spot, t: number, long: number, side: number, { tall }: Size): Pose {
  const floor = groundAt(w.stage, spot.x, spot.z, 60);
  const k = out(t / 60);
  const drift = clamp(t / long);
  return round(spot, floor, spot.yaw - side * mix(0.7, 0.34 - 0.1 * drift, k), tall * mix(1.35, 2.1, k), tall * 0.24, tall * 0.52, 40, mix(0.1, 0.4, k));
}
