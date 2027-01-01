import { clamp } from "#/math.ts";
import { mix } from "#/motion/index.ts";
import { segmentHit, type Fighter } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { freer } from "./aside.ts";

const RAD = Math.PI / 180;
const TURN = Math.PI;
const CORE = 9.5;
const PULL = 0.45;
const BODY = { wide: 10, tall: 11 };
const ROOM = { x: 0.8, y: 0.8 };
const LEAST = 46;
const SQUARE = { least: 58 * RAD, open: 74 * RAD, most: 92 * RAD };
const PACE = { out: 3.4 * RAD, back: 2.4 * RAD };
const FAR = 5;
const SLACK = 5;
const SIDE = 6;
const CLEAR = 0.8;

export const DUET = { fov: 46, rise: 11 * RAD, apart: 130 };

const wrap = (a: number): number => a - Math.round(a / (TURN * 2)) * TURN * 2;

interface Spot {
  x: number;
  y: number;
  z: number;
}
export interface Sighting extends Spot {
  r: number;
}

interface State extends Spot {
  yaw: number;
  wide: number;
  tall: number;
  own: Spot;
  foe: Spot;
}

const spot = ({ x, y, z }: Spot): Spot => ({ x, y, z });
const centre = (a: Spot, b: Spot): Spot => ({
  x: mix(b.x, a.x, PULL),
  y: mix(b.y, a.y, PULL) + CORE,
  z: mix(b.z, a.z, PULL),
});
const carried = (foe: Spot, was: Spot, own: Spot): Spot => ({
  x: foe.x + own.x - was.x,
  y: foe.y + own.y - was.y,
  z: foe.z + own.z - was.z,
});

function open(stage: Stage, a: Spot, b: Spot, yaw: number): number {
  const o = centre(a, b);
  const flat = Math.cos(DUET.rise) * LEAST;
  const hit = segmentHit(
    stage,
    o.x,
    o.y + 4,
    o.z,
    o.x - Math.sin(yaw) * flat,
    o.y + 4 + Math.sin(DUET.rise) * LEAST,
    o.z - Math.cos(yaw) * flat,
  );
  return hit < 0 ? 1 : hit;
}

export class Duet {
  private cur: State = {
    yaw: 0,
    x: 0,
    y: 0,
    z: 0,
    wide: 0,
    tall: 0,
    own: { x: 0, y: 0, z: 0 },
    foe: { x: 0, y: 0, z: 0 },
  };
  private prev: State = this.cur;
  private partner = -1;
  live = false;
  held = false;

  get yaw(): number {
    return this.cur.yaw;
  }

  hold(stage: Stage, a: Fighter, b: Fighter, line: number, first: number, off: number): void {
    const wide = clamp(Math.abs(off), SQUARE.open, SQUARE.most);
    const yaw = (side: number): number => line + side * wide;
    const side = freer(first, CLEAR, (q) => open(stage, a, b, yaw(q)));
    this.partner = b.slot;
    this.held = true;
    this.cur = { ...this.cur, yaw: yaw(side) };
    if (this.live) return;
    Object.assign(this.cur, centre(a, b), { own: spot(a), foe: spot(b) });
    this.fit(1);
    this.prev = this.cur;
    this.live = true;
  }

  drop(): void {
    this.live = this.held = false;
  }

  tick(stage: Stage, a: Fighter, target: Fighter | undefined, pace: number): void {
    this.prev = this.cur;
    this.held &&= target !== undefined;
    const own = spot(a);
    const foe =
      target?.slot === this.partner ? spot(target) : carried(this.cur.foe, this.cur.own, own);
    const c = { ...this.cur, own, foe };
    const o = centre(own, foe);
    const gap = Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z);
    const near = Math.max(0.16, 1 - SLACK / Math.max(0.01, gap));
    for (const k of ["x", "y", "z"] as const) c[k] += (o[k] - c[k]) * near;
    const [dx, dz] = [foe.x - own.x, foe.z - own.z];
    if (Math.hypot(dx, dz) > FAR) {
      const line = Math.atan2(dx, dz);
      const off = wrap(c.yaw - line);
      const wide = Math.abs(off);
      const side = off > 0 ? 1 : -1;
      const seen = (yaw: number): number => open(stage, own, foe, yaw);
      if (wide > SQUARE.most) {
        const to = c.yaw - side * Math.min(PACE.back, (wide - SQUARE.most) * 0.1) * pace;
        if (seen(to) >= seen(c.yaw)) c.yaw = wrap(to);
      } else if (wide < SQUARE.least) {
        const way = freer(side, CLEAR, (q) => seen(line + q * SQUARE.least));
        const left = SQUARE.least - way * side * wide;
        c.yaw = wrap(c.yaw + way * Math.min(PACE.out, left * 0.14) * pace);
      }
    }
    this.cur = c;
    this.fit(0);
  }

  frame(alpha: number, half: number, aspect: number): Sighting {
    const [a, b] = [this.prev, this.cur];
    const m = (k: "x" | "y" | "z" | "wide" | "tall"): number => mix(a[k], b[k], alpha);
    return {
      x: m("x"),
      y: m("y"),
      z: m("z"),
      r: Math.max(LEAST, m("wide") / (ROOM.x * half * aspect), m("tall") / (ROOM.y * half)),
    };
  }

  foe(alpha: number): Spot {
    const [a, b] = [this.prev.foe, this.cur.foe];
    return { x: mix(a.x, b.x, alpha), y: mix(a.y, b.y, alpha), z: mix(a.z, b.z, alpha) };
  }

  private fit(at: 0 | 1): void {
    const c = this.cur;
    const [rx, rz] = [-Math.cos(c.yaw), Math.sin(c.yaw)];
    let [wide, tall] = [0, 0];
    for (const f of [c.own, c.foe]) {
      wide = Math.max(wide, Math.abs((f.x - c.x) * rx + (f.z - c.z) * rz) + BODY.wide);
      tall = Math.max(tall, Math.abs(f.y + CORE - c.y) + BODY.tall);
    }
    const ease = (was: number, to: number): number =>
      at ? to : was + (to - was) * (to > was ? 0.3 : 0.045);
    c.wide = ease(c.wide, wide);
    c.tall = ease(c.tall, tall);
  }
}

export function backing(
  points: readonly (readonly [number, number, number])[],
  eye: { x: number; y: number; z: number },
  yaw: number,
  pitch: number,
  half: number,
  aspect: number,
): number {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [sp, cp] = [Math.sin(pitch), Math.cos(pitch)];
  let back = 0;
  for (const [x, y, z] of points) {
    const [dx, dy, dz] = [x - eye.x, y - eye.y, z - eye.z];
    const flat = dx * s + dz * c;
    const deep = flat * cp + dy * sp;
    const high = dy * cp - flat * sp;
    const side = Math.abs(dz * s - dx * c) + SIDE;
    back = Math.max(
      back,
      side / (0.94 * half * aspect) - deep,
      Math.abs(high) / (0.88 * half) - deep,
    );
  }
  return clamp(back, 0, 140);
}
