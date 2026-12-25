import { Vector3 } from "three/webgpu";
import { lin, type V } from "#/render/index.ts";
import { alive, bySlot, groundAt, type Shot, type World } from "#/sim/index.ts";
import type { Look, ShotSpec } from "#/tuning/index.ts";
import { xyz } from "#/vec.ts";
import { GLOW } from "./glows.ts";
import { IRON, type Kit } from "./kit.ts";

const HAZARD: V = lin(0xe0920a);
const GLASS: V = lin(0xd8e6ea);
const N = 4;

interface Fit {
  far: number;
  high: number;
  size: number;
  spin: number;
  chips: V;
}

const BOOMS: Fit = { far: 8.6, high: 4.6, size: 0.34, spin: 0.036, chips: HAZARD };
const LENSES: Fit = { far: 9.2, high: 9.4, size: 0.62, spin: 0.052, chips: GLASS };
const MIST: V = [0.8, 0.85, 0.88];
const MURK: V = [0.3, 0.28, 0.38];
const HEED = 34;

const unit = (x: number): number => Math.min(1, Math.max(0, x));

export interface Worn {
  look: Look;
  team: number;
  spec: ShotSpec;
  age: number;
  hp: number;
  now: Vector3;
  jolt: { at: number; k: number };
  boards: number[];
}

interface Plate {
  at: Vector3;
  yaw: number;
  lean: number;
  size: number;
}

const RING = Math.PI * 2;

const fitOf = ({ look }: Pick<Worn, "look">): Fit => (look === "lens" ? LENSES : BOOMS);
const grown = ({ spec }: Worn, age: number): number =>
  Math.min(1, age / 12, Math.max(0.01, (spec.life - age) / 14));

export const whole = ({ spec }: Pick<Worn, "spec">, hp: number): number =>
  Math.max(0, Math.ceil((hp / spec.hp!) * N));

function plate(t: Worn, clock: number, age: number, p: Vector3, turn: number): Plate {
  const fit = fitOf(t);
  const k = grown(t, age);
  const yaw = clock * fit.spin + turn;
  const push = t.jolt.k * Math.max(0, Math.cos(yaw - t.jolt.at)) ** 3;
  const far = fit.far * (0.4 + 0.6 * k) - 2.8 * push;
  return {
    at: new Vector3(
      p.x + Math.sin(yaw) * far,
      p.y + fit.high + 0.5 * Math.sin(age * 0.05 + turn),
      p.z + Math.cos(yaw) * far,
    ),
    yaw,
    lean: -0.55 * push,
    size: fit.size * k,
  };
}

export function halo(kit: Kit, t: Worn, alpha: number, p: Vector3): void {
  if (t.look !== "lens") return;
  const k = grown(t, t.age + alpha);
  const far = LENSES.far * (0.4 + 0.6 * k);
  const [struck, tone] = [t.jolt.k, kit.sides.tone(t.team, 1.2)];
  const at: V = [p.x, p.y + LENSES.high, p.z];
  kit.loop(at, [1, 0, 0], [0, 0, 1], far, 0.3 + 0.7 * struck, tone, k * (0.55 + 0.45 * struck));
}

export const plates = (t: Worn, clock: number, alpha: number, p: Vector3): Plate[] =>
  t.boards.map((turn) => plate(t, clock + alpha, t.age + alpha, p, turn));

function shatter(kit: Kit, w: World, t: Worn, turn: number): void {
  const { at, yaw } = plate(t, w.frame, t.age, t.now, turn);
  const way: V = [Math.sin(yaw) * 0.8, 0.5, Math.cos(yaw) * 0.8];
  const floor = groundAt(w.stage, at.x, at.z, at.y + 3);
  kit.glows.add(GLOW.star, {
    at: xyz(at),
    size: 7,
    color: [7, 5, 2.4],
    life: 5,
    hold: 0.5,
    front: 4,
  });
  kit.sparks(xyz(at), 9, 1.7, { way, spread: 0.8, life: 20, size: 0.14 });
  kit.debris(xyz(at), 6, 0.95, floor, { paint: fitOf(t).chips, size: 0.62, way });
  kit.debris(xyz(at), 5, 0.8, floor, { paint: IRON, size: 0.5, way });
  kit.puffs(xyz(at), 3, { stage: w.stage, size: 1.5, speed: 0.4, alpha: 0.5, life: 26, up: 0.04 });
  kit.quake(at.x, at.y, at.z, 0.35);
}

export function guard(
  kit: Kit,
  w: World,
  t: Worn,
  hp: number,
  blow: { x: number; z: number } | undefined,
): void {
  t.jolt.k *= 0.86;
  if (blow) t.jolt = { at: Math.atan2(blow.x - t.now.x, blow.z - t.now.z), k: 1 };
  const n = whole(t, hp);
  if (!t.boards.length && t.age < 3) t.boards = Array.from({ length: n }, (_, i) => (i / n) * RING);
  const facing = (turn: number): number => Math.cos(w.frame * fitOf(t).spin + turn - t.jolt.at);
  while (t.boards.length > n) {
    const lost = t.boards.reduce((a, b) => (facing(b) > facing(a) ? b : a));
    t.boards = t.boards.filter((q) => q !== lost);
    shatter(kit, w, t, lost);
  }
  const first = t.boards[0] ?? 0;
  t.boards = t.boards.map(
    (q, i) => q + (((first + (i / n) * RING - q + Math.PI * 3) % RING) - Math.PI) * 0.09,
  );
}

export function shroud(kit: Kit, w: World, s: Shot, tow: Vector3): void {
  const v = bySlot(w, s.bearer)!;
  const k = Math.min(1, s.age / 14, (s.spec.life - s.age) / 40);
  const blind = v.team !== s.team;
  const whirl = blind ? 0.3 : 0.13;
  for (let i = 0; i < 3; i++) {
    const a = kit.r(Math.PI);
    const up = blind ? kit.r(15, 1) : 15 * kit.r(1, 0) ** 1.6;
    const far = blind ? kit.r(10.5, 6.5) - Math.abs(up - 8) * 0.3 : kit.r(8, 4.6) * (1 - up / 34);
    const [x, z] = [s.x + Math.cos(a) * far, s.z + Math.sin(a) * far];
    kit.clouds.add({
      at: [x, Math.max(groundAt(w.stage, x, z, s.y + 4) + 0.6, s.y + up), z],
      vel: [-Math.sin(a) * whirl, 0.015, Math.cos(a) * whirl],
      tow,
      size: blind ? kit.r(4, 2.4) : kit.r(4.4, 2.8),
      grow: 0.05,
      tint: blind ? MURK : MIST,
      alpha: (blind ? 0.7 : 0.62 - up * 0.024) * k,
      life: 36,
      drag: 0.985,
      from: 7,
      tilt: 3,
    });
  }
}

export function eager(w: World, s: Shot): number {
  const { relay, wary, every = 1 } = s.spec;
  if (s.fuse) return unit(1 - s.fuse / every / 2);
  if (relay) {
    const f = bySlot(w, s.owner);
    return f?.action && relay.includes(f.action.id) && f.moveFrame <= f.action.start
      ? unit(f.moveFrame / f.action.start)
      : 0;
  }
  if (!wary) return 0;
  const near = Math.min(
    ...w.fighters
      .filter((v) => v.team !== s.team && alive(v))
      .map((v) => Math.hypot(v.x - s.x, v.z - s.z)),
  );
  return unit((wary + HEED - near) / HEED) * unit(s.age / Math.max(1, s.spec.delay ?? 0));
}

export function strain(kit: Kit, w: World, s: Shot, k: number): void {
  const tone = kit.sides.tone(s.team, 1.3);
  kit.glows.add(GLOW.ring, {
    at: [s.x, s.y + (s.spec.look === "buoy" ? 0 : 1.6), s.z],
    size: 2.6 + 7.5 * (1 - k) ** 1.2,
    color: tone,
    life: 1,
    alpha: Math.min(1, 0.3 + k),
    hold: 0.95,
    spin: 0,
  });
  if (s.spec.look === "buoy" || s.age % 4) return;
  const g = groundAt(w.stage, s.x, s.z, s.y + 3);
  if (k > 0.3)
    kit.puffs([s.x, g, s.z], 1, {
      stage: w.stage,
      size: 0.9,
      speed: 0.3 * k,
      alpha: 0.5,
      life: 22,
      up: 0.05,
      ring: 1.4,
    });
}

export function loose(kit: Kit, w: World, s: Shot): void {
  const at = xyz(s);
  const dir = new Vector3(s.vx, s.vy, s.vz).normalize();
  kit.glows.add(GLOW.star, {
    at,
    size: 7,
    color: kit.sides.tone(s.team, 4, 0.6),
    life: 5,
    hold: 0.6,
    front: 3,
  });
  kit.glows.add(GLOW.disc, {
    at,
    normal: xyz(dir),
    size: 2,
    grow: 1.1,
    color: kit.sides.tone(s.team, 1.2),
    alpha: 1,
    life: 12,
    hold: 0.95,
    spin: 0,
  });
  const g = groundAt(w.stage, s.x, s.z, s.y + 3);
  if (s.y - g > 6) return;
  kit.skirt([s.x, g, s.z], 5, { stage: w.stage, tall: 1.6, alpha: 0.7, life: 26 });
  kit.debris([s.x, g + 0.5, s.z], 4, 0.6, g, { paint: kit.dust, size: 0.36 });
}
