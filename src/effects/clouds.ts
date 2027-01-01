import {
  clamp,
  dot,
  float,
  floor,
  fract,
  max,
  min,
  mix,
  positionView,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Mesh, Vector3 } from "three/webgpu";
import {
  billboard,
  cutAt,
  elapse,
  f1,
  f2,
  f3,
  f4,
  flame,
  stretchToSolid,
  type Air,
  type Batch,
  type F1,
  type F2,
  type F3,
  type F4,
  type V,
} from "#/render/index.ts";
import type { Peek } from "./peek.ts";
import { plumeSheets } from "./plume.ts";
import { FRAMES } from "./unroll.ts";

export interface PuffOptions {
  at: V;
  size: number;
  life: number;
  tint: V;
  book?: number;
  vel?: V;
  grow?: number;
  alpha?: number;
  from?: number;
  to?: number;
  fire?: number;
  drag?: number;
  lift?: number;
  spin?: number;
  tilt?: number;
  wide?: number;
  delay?: number;
  lit?: number;
  rush?: number;
  tow?: Vector3;
}

interface Puff extends Required<Omit<PuffOptions, "at" | "vel" | "tint" | "tow">> {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  mx: number;
  my: number;
  mz: number;
  tow: Vector3 | undefined;
  tint: V;
  age: number;
  roll: number;
  turn: number;
  flip: number;
  hx: number;
  hz: number;
  d: number;
}

const PARTED = 0.8;
const COOLS = 0.8;

type Layered = { depth(n: unknown): F4 };
const page = (sheet: unknown, at: F2, layer: F1): F4 =>
  (texture(sheet as never, at) as unknown as Layered).depth(layer);

export class Clouds {
  private readonly limit: number;
  readonly mesh: Mesh;
  private readonly batch: Batch;
  private list: Puff[] = [];
  private seed = 11;

  constructor(limit: number, air: Air, peek: Peek, order: number) {
    this.limit = limit;
    const {
      batch: b,
      rows: [A, B, C, D],
      axes: [right, up, back],
      corner: q,
      spin: [cr, sr],
    } = billboard(limit, order);
    const ax = f3(right.mul(cr).add(up.mul(sr)));
    const ay = f3(up.mul(cr).sub(right.mul(sr)));
    const m = b.material;
    const at = f3(
      A.xyz.add(
        ax
          .mul(q.x.mul(D.z))
          .add(ay.mul(q.y.add(D.w)))
          .mul(A.w),
      ),
    );
    m.positionNode = at;
    const local = (d: F3): F3 => f3(vec3(dot(d, ax).mul(D.y), dot(d, ay), dot(d, back)));
    const plus = (d: F3): F3 => f3(max(d, 0).mul(max(d, 0)));
    const minus = (d: F3): F3 => plus(f3(d.negate()));
    const sun = local(f3(air.sun));
    const sky = local(f3(vec3(0, 1, 0)));
    const [sunP, sunN, skyP, skyN] = [plus(sun), minus(sun), plus(sky), minus(sky)].map((n, i) =>
      f3(varying(n, `vL${i}`)),
    ) as [F3, F3, F3, F3];
    const mist = f1(varying(air.fade(at), "vMist"));
    const st = f2(vec2(q.x.mul(D.y), q.y.negate()).mul(0.5).add(0.5));
    const frame = clamp(C.x, 0, FRAMES - 1.001);
    const base = f1(C.w.add(0.5).floor().mul(FRAMES));
    const f0 = f1(floor(frame));
    const [one, two] = plumeSheets();
    const near = f1(fract(frame));
    const [l0, l1] = [f1(base.add(f0)), f1(base.add(min(f0.add(1), FRAMES - 1)))];
    const s = f4(mix(page(one, st, l0), page(one, st, l1), near));
    const t = f4(mix(page(two, st, l0), page(two, st, l1), near));
    const P = f3(vec3(s.x, s.y, t.z));
    const N = f3(vec3(t.x, t.y, s.z));
    const lit = f1(dot(P, sunP).add(dot(N, sunN)));
    const high = f1(dot(P, skyP).add(dot(N, skyN)));
    const low = f1(dot(N, skyP).add(dot(P, skyN)));
    const day = f1(cutAt(lit, 0.2).mul(0.3).add(cutAt(lit, 0.42).mul(0.34)));
    const shade = f3(
      f3(air.light)
        .mul(day.mul(D.x))
        .add(f3(air.sky).mul(cutAt(high, 0.3).mul(0.3).add(0.42)))
        .add(f3(air.bounce).mul(low)),
    );
    const heat = f1(t.w.mul(t.w));
    const soft = clamp(
      stretchToSolid().sub(1).mul(positionView.z.negate()).div(A.w.mul(0.32).add(0.4)),
      0,
      1,
    );
    const clear = f1(float(1).sub(peek.through(f3(varying(at, "vAt"))).mul(PARTED)));
    const cover = f1(
      mix(cutAt(f1(s.w), 0.26), s.w, C.w)
        .mul(B.w)
        .mul(soft)
        .mul(clear),
    );
    const body = f3(mix(f3(B.xyz).mul(shade), f3(varying(air.veil(at), "vVeil")), mist.mul(0.8)));
    const out = f3(body.add(flame(heat).mul(C.z)).mul(cover));
    m.outputNode = vec4(out, cover) as unknown as F4;
    this.batch = b;
    this.mesh = b.mesh;
  }

  private dice(): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  }

  add(o: PuffOptions): void {
    if (this.list.length >= this.limit) this.list.shift();
    const v = o.vel ?? [0, 0, 0];
    const tilt = o.tilt ?? 0.5;
    this.list.push({
      x: o.at[0],
      y: o.at[1],
      z: o.at[2],
      vx: v[0],
      vy: v[1],
      vz: v[2],
      mx: 0,
      my: 0,
      mz: 0,
      tow: o.tow,
      tint: o.tint,
      size: o.size,
      life: o.life,
      book: o.book ?? 1,
      grow: o.grow ?? 0,
      alpha: o.alpha ?? 1,
      from: o.from ?? 0,
      to: o.to ?? FRAMES - 1,
      fire: o.fire ?? 0,
      drag: o.drag ?? 0.92,
      lift: o.lift ?? 0,
      spin: o.spin ?? 0.003,
      tilt,
      wide: o.wide ?? 0,
      delay: o.delay ?? 0,
      lit: o.lit ?? 1,
      rush: o.rush ?? 1,
      age: 0,
      roll: (this.dice() * 2 - 1) * tilt,
      turn: (o.spin ?? 0.003) * (this.dice() > 0.5 ? 1 : -1),
      flip: this.dice() > 0.5 ? 1 : -1,
      hx: v[0] / (Math.hypot(v[0], v[2]) || 1),
      hz: v[2] / (Math.hypot(v[0], v[2]) || 1),
      d: 0,
    });
  }

  tick(): void {
    elapse(this.list, (s) => {
      s.vx *= s.drag;
      s.vy = s.vy * s.drag + s.lift;
      s.vz *= s.drag;
      const held = s.tow ? Math.min(1, 2.4 * (1 - s.age / s.life)) : 0;
      s.mx = s.vx + (s.tow?.x ?? 0) * held;
      s.my = s.vy + (s.tow?.y ?? 0) * held;
      s.mz = s.vz + (s.tow?.z ?? 0) * held;
      s.x += s.mx;
      s.y += s.my;
      s.z += s.mz;
      s.roll += s.turn;
      s.size += s.grow * (1 - s.age / s.life);
    });
  }

  write(alpha: number, eye: Vector3, soft: number): void {
    const back = 1 - alpha;
    const burns = 1 - soft * COOLS;
    const live = this.list.filter((s) => s.delay <= 0);
    for (const s of live) s.d = (s.x - eye.x) ** 2 + (s.y - eye.y) ** 2 + (s.z - eye.z) ** 2;
    live.sort((a, b) => b.d - a.d);
    this.batch.begin();
    for (const s of live) {
      const t = Math.max(0, s.age - back) / s.life;
      const near = Math.min(1, Math.max(0, (Math.sqrt(s.d) - 13 - s.size * 0.8) / 24));
      if (near <= 0) continue;
      const fade = Math.min(1, (1 - t) * 2.4) * Math.min(1, (s.age + alpha) / 2);
      const frame = s.from + (s.to - s.from) * (1 - (1 - t) ** s.rush);
      const face = s.wide
        ? Math.abs((eye.x - s.x) * s.hx + (eye.z - s.z) * s.hz) /
          Math.max(0.01, Math.hypot(eye.x - s.x, eye.z - s.z))
        : 0;
      this.batch.put(
        [s.x - s.mx * back, s.y - s.my * back, s.z - s.mz * back, Math.max(0.01, s.size)],
        [s.tint[0], s.tint[1], s.tint[2], s.alpha * fade * near],
        [frame, s.roll, s.fire * burns, s.book],
        [s.lit, s.flip, s.wide ? s.wide * (0.45 + 0.55 * face) : 1, s.wide ? 1 : 0],
      );
    }
    this.batch.end();
  }

  clear(): void {
    this.list.length = 0;
  }
}
