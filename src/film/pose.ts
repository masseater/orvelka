import { Vector3 } from "three/webgpu";
import { clickOf, type MechRig, type Playing } from "#/motion/index.ts";
import { ST, bySlot, groundAt, spec, type SimEvent, type World } from "#/sim/index.ts";
import { HERO, type Spot } from "#/sparring/index.ts";
import { ENTER } from "./edit.ts";
import { onScreen, type Size, type Vec, type View } from "./lens.ts";

const KNEEL = 12;
const EDGE = 0.94;
const ROOMIEST = 1.5;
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
  Object.assign(f, {
    x,
    z,
    y,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw,
    target: -1,
    grounded: lift > 0 ? 0 : 1,
    state: ST.ground,
    stateFrame: t,
    stateLength: 0,
    action: null,
    meleeKey: "",
    hitstop: 0,
  });
  return { t: "land", a: HERO, b: -1, x, y, z, v: 0, s: "" };
}

const landing = (beat: number): number => Math.round(ENTER.land * beat);
const windOf = (w: World): number => clickOf(spec(bySlot(w, HERO)!).id);

export const clickAt = (w: World, beat: number): number =>
  Math.round((ENTER.land + Math.ceil((windOf(w) + KNEEL) / beat)) * beat);

export function arrive(w: World, spot: Spot, t: number, beat: number): Act {
  const s = landing(beat) - t;
  const down = put(w, spot, t, descent(s));
  const wind = windOf(w);
  const kneel = clickAt(w, beat) - landing(beat) - wind;
  const f = bySlot(w, HERO)!;
  if (s > 0)
    Object.assign(f, { state: ST.enter, stateFrame: Math.max(0, 60 - s), vy: -1.5 - 0.06 * s });
  else if (s > -kneel)
    Object.assign(f, { state: ST.land, stateFrame: -s, stateLength: Math.max(38, kneel + 12) });
  if (!s) w.events.push(down);
  const at = -s - kneel;
  return {
    play: at >= 0 ? { name: "enter", t: at } : null,
    cue: s === 0 ? "drop" : at === wind - 16 ? "pose" : null,
  };
}

export function stay(w: World, spot: Spot, t: number): Act {
  put(w, spot, t, 0);
  return { play: { name: "win", t }, cue: null };
}

const round = (
  { x, z }: Spot,
  floor: number,
  yaw: number,
  far: number,
  high: number,
  look: number,
  fov: number,
  shift = 0,
): View => {
  const [s, k] = [Math.sin(yaw), Math.cos(yaw)];
  const wide = Math.tan((fov * RAD) / 2) * (16 / 9) * far * shift;
  const [ox, oz] = [k * wide, -s * wide];
  return {
    eye: [x + s * far + ox, floor + high, z + k * far + oz],
    look: [x + ox, floor + look, z + oz],
    fov,
  };
};

export function outlineOf({ model, mesh: { joints } }: MechRig): Vec[] {
  const far = model.levels.at(-1)!;
  const [at, bone] = [far.getAttribute("position"), far.getAttribute("skinIndex")];
  const moved = joints.bones.map((b, i) => b.matrixWorld.clone().multiply(joints.rest[i]!));
  return Array.from({ length: at.count }, (_, i) =>
    new Vector3().fromBufferAttribute(at, i).applyMatrix4(moved[bone.getX(i)]!).toArray(),
  );
}

export function roomFor(outline: readonly Vec[], from: (room: number) => View): number {
  const held = (view: View): boolean =>
    outline.every((p) => {
      const { x, y } = onScreen(view, ...p);
      return Math.abs(x) < EDGE && y < EDGE;
    });
  let room = 1;
  while (room < ROOMIEST && !held(from(room))) room += 0.02;
  return room;
}

export function watchFall(
  w: World,
  spot: Spot,
  t: number,
  beat: number,
  side: number,
  { tall }: Size,
  room: number,
): View {
  const s = landing(beat) - t;
  const floor = groundAt(w.stage, spot.x, spot.z, 60);
  const k = out((t - landing(beat)) / 150);
  const far = tall * mix(2.5, 2.05, k) * room;
  return round(
    spot,
    floor,
    spot.yaw + side * mix(0.5, 0.3, k),
    far,
    tall * 0.16,
    tall * 0.5 * room + Math.min(70, descent(s) * 0.92),
    40,
    0.4,
  );
}

export function watchFace(
  w: World,
  spot: Spot,
  t: number,
  long: number,
  nth: number,
  side: number,
  { tall }: Size,
  head: readonly [number, number, number],
): View {
  const k = smooth(t / long);
  const floor = groundAt(w.stage, spot.x, spot.z, 60);
  if (nth === 0) {
    const yaw = spot.yaw + side * mix(0.78, 0.6, k);
    const far = mix(14, 12.4, k);
    const [x, y, z] = head;
    return {
      eye: [x + Math.sin(yaw) * far, y + mix(-1.2, 0.6, k), z + Math.cos(yaw) * far],
      look: [x, y - 0.4, z],
      fov: 34,
    };
  }
  return round(
    spot,
    floor,
    spot.yaw - side * mix(0.62, 0.42, k),
    tall * 1.15,
    tall * 0.34,
    tall * mix(0.4, 0.82, out(t / long)),
    36,
  );
}

export function watchLast(
  w: World,
  spot: Spot,
  t: number,
  long: number,
  side: number,
  { tall }: Size,
  room: number,
): View {
  const floor = groundAt(w.stage, spot.x, spot.z, 60);
  const k = out(t / 60);
  const drift = clamp(t / long);
  return round(
    spot,
    floor,
    spot.yaw - side * mix(0.7, 0.34 - 0.1 * drift, k),
    tall * mix(1.35, 2.1, k) * room,
    tall * 0.24,
    tall * 0.52 * room,
    40,
    mix(0.1, 0.4, k),
  );
}
