import {
  ST,
  bySlot,
  cloneWorld,
  segmentHit,
  stepWorld,
  surfaceAt,
  type World,
} from "#/sim/index.ts";
import { FOE, HERO, MATE, type Bout } from "#/sparring/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { Obstacle } from "./obstacle.ts";
import type { Place } from "./place.ts";

const RAD = Math.PI / 180;
const ASPECT = 16 / 9;
const SAFE = { left: -0.88, right: 0.88, low: -0.6, high: 0.66, tall: 0.62 } as const;
const SOLO = { ...SAFE, low: -0.84, high: 0.84, tall: 0.8 } as const;
export type Room = Partial<Record<keyof typeof SAFE, number>>;
const HOLD = 9;
const EVERY = 5;
const ANGLES = [26, 38, 52, 66, 80, 94, 108, 122, 138] as const;
const PITCHES = [2, 8, 18, 32] as const;
const FOVS = [34, 46] as const;
const DRIFT = 7;
const ORBITS = [-58, -32, 32, 58] as const;
const FINALISTS = 12;
const CLEAR = 2.6;
const GUEST = 70;
const LOFT = { free: 24, rate: 0.6 } as const;
const PUSH = 0.05;
const AIM = { pair: 0.46, solo: 0.72 } as const;
const LESSER = 0.85;
const GIRTH = 0.62;
const SIGHT = 2;
const TIERS = [0.25, 0.55, 0.9] as const;
const GRID = [-0.92, -0.5, 0, 0.5, 0.92].flatMap((x) =>
  [-0.6, -0.1, 0.4, 0.85].map((y) => [x, y] as const),
);

export type Vec = readonly [number, number, number];
export interface View {
  eye: Vec;
  look: Vec;
  fov: number;
}
export interface Size {
  tall: number;
  wide: number;
}
interface Body {
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: Size;
}
export type Track = readonly (readonly Body[])[];

const loft = (high: number): number =>
  high > LOFT.free ? LOFT.free + (high - LOFT.free) * LOFT.rate : high;
const bodyOf = (w: World, slot: number, size: Size): Body | null => {
  const f = bySlot(w, slot)!;
  return f.state === ST.dead ? null : { x: f.x, y: f.y, z: f.z, yaw: f.yaw, size };
};

export function follow(
  bout: Bout,
  from: number,
  frames: number,
  [hero, foe, other]: readonly [Size, Size, Size],
  alone = false,
): Track {
  const w = cloneWorld(bout.start);
  const out: Body[][] = [];
  for (let t = 0; t < from + frames; t++) {
    stepWorld(
      w,
      bout.words.map((list) => list[t] ?? list.at(-1)!),
    );
    if (t < from) continue;
    const me = bodyOf(w, HERO, hero)!;
    const guests = w.assists
      .filter((a) => a.owner === HERO && Math.hypot(a.x - me.x, a.z - me.z) < GUEST)
      .map((a): Body => ({ x: a.x, y: a.y, z: a.z, yaw: a.yaw, size: other }));
    out.push([
      me,
      ...(alone
        ? []
        : [bodyOf(w, FOE, foe), bodyOf(w, MATE, other), ...guests].filter((b) => b !== null)),
    ]);
  }
  return out;
}

const lowered = (track: Track): Track =>
  track.map((bodies) => {
    const floor = Math.min(...bodies.slice(0, 2).map((b) => b.y));
    return bodies.map((b) => ({ ...b, y: floor + loft(b.y - floor) }));
  });

interface Aim {
  yaw: number;
  pitch: number;
  fov: number;
  sweep: number;
}

const spread = (list: readonly number[], n: number, pick: (...v: number[]) => number): number[] =>
  list.map((_, i) => pick(...list.slice(Math.max(0, i - n), i + n + 1)));
function soften(list: readonly number[], n: number): number[] {
  let sum = 0;
  const heap = [0, ...list.map((v) => (sum += v))];
  return list.map((_, i) => {
    const [a, b] = [Math.max(0, i - n), Math.min(list.length, i + n + 1)];
    return (heap[b]! - heap[a]!) / (b - a);
  });
}
const calm = (list: readonly number[], pick: (...v: number[]) => number): number[] =>
  soften(soften(spread(list, HOLD * 2, pick), HOLD), HOLD);

export function shootAll(track: Track, { yaw, pitch, fov, sweep }: Aim, room: Room = {}): View[] {
  const ty = Math.tan((fov * RAD) / 2);
  const tx = ty * ASPECT;
  const { left, right, low, high, tall } = { ...(track[0]!.length > 1 ? SAFE : SOLO), ...room };
  const last = Math.max(1, track.length - 1);
  const mid = (["x", "y", "z"] as const).map((k) =>
    soften(
      soften(
        track.map(
          (bodies) => bodies.slice(0, 2).reduce((n, b) => n + b[k], 0) / Math.min(2, bodies.length),
        ),
        HOLD,
      ),
      HOLD,
    ),
  );
  const axes = track.map((_, t) => {
    const a = yaw + sweep * (t / last - 0.5);
    const [s, c, sp, cp] = [Math.sin(a), Math.cos(a), Math.sin(pitch), Math.cos(pitch)];
    return {
      r: [c, 0, -s] as Vec,
      u: [-s * sp, cp, -c * sp] as Vec,
      d: [s * cp, sp, c * cp] as Vec,
    };
  });
  const dot = (a: Vec, x: number, y: number, z: number): number => a[0] * x + a[1] * y + a[2] * z;
  const edge = track.map((bodies, t) => {
    const { r, u, d } = axes[t]!;
    const e = { a: -1e9, b: 1e9, c: -1e9, e: 1e9, f: -1e9 };
    for (const { x, y, z, size } of bodies) {
      for (const h of [0, size.tall]) {
        const [px, py, pz] = [x - mid[0]![t]!, y + h - mid[1]![t]!, z - mid[2]![t]!];
        const [pr, pu, pd] = [dot(r, px, py, pz), dot(u, px, py, pz), dot(d, px, py, pz)];
        e.a = Math.max(e.a, pr + size.wide + right * tx * pd);
        e.b = Math.min(e.b, pr - size.wide + left * tx * pd);
        e.c = Math.max(e.c, pu + high * ty * pd);
        e.e = Math.min(e.e, pu + low * ty * pd);
        e.f = Math.max(e.f, pd + size.tall / (2 * ty * tall));
      }
    }
    return e;
  });
  const [A, C, F] = (["a", "c", "f"] as const).map((k) =>
    calm(
      edge.map((q) => q[k]),
      Math.max,
    ),
  );
  const [B, E] = (["b", "e"] as const).map((k) =>
    calm(
      edge.map((q) => q[k]),
      Math.min,
    ),
  );
  const far = calm(
    edge.map((_, t) =>
      Math.max(
        (A![t]! - B![t]!) / (tx * (right - left)),
        (C![t]! - E![t]!) / (ty * (high - low)),
        F![t]!,
      ),
    ),
    Math.max,
  ).map((q, t) => q * (1 + PUSH * (1 - t / last)));
  return track.map((_, t) => {
    const { r, u, d } = axes[t]!;
    const q = far[t]!;
    const er = (A![t]! - right * tx * q + B![t]! - left * tx * q) / 2;
    const eu = (C![t]! - high * ty * q + E![t]! - low * ty * q) / 2;
    const eye = [0, 1, 2].map(
      (i) => mid[i]![t]! + r[i]! * er + u[i]! * eu + d[i]! * q,
    ) as unknown as Vec;
    return { eye, look: [eye[0] - d[0] * q, eye[1] - d[1] * q, eye[2] - d[2] * q], fov };
  });
}

export function onScreen(
  { eye, look, fov }: View,
  x: number,
  y: number,
  z: number,
): { x: number; y: number; far: number } {
  const [dx, dy, dz] = [eye[0] - look[0], eye[1] - look[1], eye[2] - look[2]];
  const long = Math.hypot(dx, dy, dz);
  const flat = Math.hypot(dx, dz) || 1e-6;
  const [fx, fy, fz] = [dx / long, dy / long, dz / long];
  const [rx, rz] = [dz / flat, -dx / flat];
  const [ux, uy, uz] = [fy * rz, fz * rx - fx * rz, -fy * rx];
  const [px, py, pz] = [x - eye[0], y - eye[1], z - eye[2]];
  const far = -(px * fx + py * fy + pz * fz);
  const ty = Math.tan((fov * RAD) / 2);
  return {
    x: (px * rx + pz * rz) / (far * ty * ASPECT),
    y: (px * ux + py * uy + pz * uz) / (far * ty),
    far,
  };
}

export interface Verdict {
  tall: number;
  rival: number;
  hidden: number;
  lost: number;
  clutter: number;
  worst: number;
  buried: number;
  cover: number;
  mixed: number;
  out: number;
  score: number;
}

function blocked(solid: Obstacle, [x, y, z]: Vec, [dx, dy, dz]: Vec, far: number): boolean {
  const long = Math.hypot(dx, dy, dz);
  for (let d = 0; d < far; d += SIGHT)
    if (solid(x + (dx / long) * d, y + (dy / long) * d, z + (dz / long) * d)) return true;
  return false;
}

function clutter({ eye, look, fov }: View, solid: Obstacle, far: number): number {
  const [dx, dy, dz] = [look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]];
  const flat = Math.hypot(dx, dz) || 1e-6;
  const long = Math.hypot(flat, dy);
  const ty = Math.tan((fov * RAD) / 2) * long;
  const [rx, rz] = [(-dz / flat) * ty * ASPECT, (dx / flat) * ty * ASPECT];
  return (
    GRID.filter(([x, y]) =>
      blocked(
        solid,
        eye,
        [
          dx + rx * x - (dx / flat) * (dy / long) * ty * y,
          dy + (flat / long) * ty * y,
          dz + rz * x - (dz / flat) * (dy / long) * ty * y,
        ],
        far,
      ),
    ).length / GRID.length
  );
}

interface Frame {
  x: number;
  low: number;
  high: number;
  wide: number;
  far: number;
}
const shared = (a: number, b: number, c: number, d: number): number =>
  Math.max(0, Math.min(b, d) - Math.max(a, c));
const overlap = (p: Frame, q: Frame): number =>
  (shared(p.x - p.wide, p.x + p.wide, q.x - q.wide, q.x + q.wide) *
    shared(p.low, p.high, q.low, q.high)) /
  (2 * p.wide * (p.high - p.low));

function frameOf(view: View, { x, y, z, size }: Body): Frame {
  const [feet, head] = [onScreen(view, x, y, z), onScreen(view, x, y + size.tall, z)];
  return {
    x: feet.x,
    low: feet.y,
    high: head.y,
    wide: (size.wide * GIRTH) / (feet.far * Math.tan((view.fov * RAD) / 2) * ASPECT),
    far: feet.far,
  };
}

export function judge(
  track: Track,
  views: readonly View[],
  stage: Stage,
  solid: Obstacle,
  sun: readonly [number, number, number],
): Verdict {
  const lit = Math.atan2(sun[0], sun[2]);
  const n = {
    tall: 0,
    rival: 0,
    hidden: 0,
    lost: 0,
    clutter: 0,
    worst: views.some(({ eye }) => solid(...eye)) ? 1 : 0,
    buried: 0,
    cover: 0,
    mixed: 0,
    out: 0,
    light: 0,
    front: 0,
    count: 0,
  };
  const unseen = [0, 0];
  for (let t = 0; t < track.length; t += EVERY) {
    const view = views[t]!;
    const { eye } = view;
    const pair = track[t]!.slice(0, 2);
    const seen = pair.map((b) => frameOf(view, b));
    const [me, foe] = [pair[0]!, seen[1]];
    const hero = seen[0]!;
    n.count++;
    n.tall += (hero.high - hero.low) / 2;
    pair.forEach((b, i) => {
      const f = seen[i]!;
      const hit = segmentHit(stage, eye[0], eye[1], eye[2], b.x, b.y + b.size.tall * 0.55, b.z);
      const veiled =
        hit >= 0 && hit < 0.97
          ? 1
          : TIERS.filter((k) =>
              blocked(
                solid,
                eye,
                [b.x - eye[0], b.y + b.size.tall * k - eye[1], b.z - eye[2]],
                f.far - b.size.wide,
              ),
            ).length / TIERS.length;
      n.hidden += veiled / pair.length;
      unseen[i] =
        veiled > 0.5 || Math.abs(f.x) > 1 || Math.abs(f.low + f.high) > 2
          ? unseen[i]! + EVERY / 60
          : 0;
      n.lost = Math.max(n.lost, unseen[i]!);
      if (Math.abs(f.x) > 0.97 || f.low < -0.94 || f.high > 0.96 || f.far < 1)
        n.out += 1 / pair.length;
    });
    if (
      eye[1] < surfaceAt(stage, eye[0], eye[2]) + CLEAR ||
      Math.max(Math.abs(eye[0]), Math.abs(eye[2])) > stage.half + 60
    )
      n.buried++;
    const mess = clutter(view, solid, hero.far * 0.75);
    n.clutter += mess;
    n.worst = Math.max(n.worst, mess);
    if (foe) {
      n.rival += Math.max(0, (foe.high - foe.low) / (hero.high - hero.low) - LESSER);
      if (foe.far < hero.far) n.cover += overlap(hero, foe);
      else n.mixed += overlap(foe, hero) ** 2;
    }
    const back = Math.atan2(eye[0] - me.x, eye[2] - me.z);
    n.light += Math.cos(back - lit);
    n.front += foe ? Math.min(0, Math.cos(back - me.yaw) + 0.45) : 2 * Math.cos(back - me.yaw);
  }
  const by = 1 / n.count;
  const aim = track[0]!.length > 1 ? AIM.pair : AIM.solo;
  const v = {
    tall: n.tall * by,
    rival: n.rival * by,
    hidden: n.hidden * by,
    lost: n.lost,
    clutter: n.clutter * by,
    worst: n.worst,
    buried: n.buried * by,
    cover: n.cover * by,
    mixed: n.mixed * by,
    out: n.out * by,
  };
  return {
    ...v,
    score:
      -Math.abs(Math.log(v.tall / aim)) * 2.4 -
      v.rival * 5 -
      v.hidden * 7 -
      v.lost * 4 -
      v.clutter * 6 -
      v.worst * 6 -
      v.buried * 9 -
      v.cover * 6 -
      v.mixed * 3 -
      v.out * 5 +
      n.light * by * 0.7 +
      n.front * by * 0.6,
  };
}

export interface Choice extends Aim {
  views: readonly View[];
  verdict: Verdict;
}

export function choose(
  track: Track,
  place: Place,
  stage: Stage,
  solid: Obstacle,
  sun: readonly [number, number, number],
  past: Choice | null,
  order: number,
  room: Room = {},
): Choice {
  const framed = lowered(track);
  const weigh = (aim: Aim): Choice => {
    const views = shootAll(framed, aim, room);
    const verdict = judge(track, views, stage, solid, sun);
    const same = past
      ? Math.max(0, 1 - Math.abs(past.yaw - aim.yaw) / (24 * RAD)) * 0.7 +
        (past.pitch === aim.pitch ? 0.15 : 0)
      : 0;
    const mirrored = Math.sin(aim.yaw - place.yaw) * place.side < 0;
    return {
      ...aim,
      views,
      verdict: {
        ...verdict,
        score:
          verdict.score -
          same -
          (mirrored ? 0.8 : 0) -
          (aim.pitch > 20 * RAD ? 0.6 : 0) -
          (aim.fov > 40 ? 0.1 : 0) -
          (Math.abs(aim.sweep) > DRIFT * RAD ? 0.15 : 0),
      },
    };
  };
  const best = (list: readonly Choice[]): Choice[] =>
    list.toSorted((p, q) => q.verdict.score - p.verdict.score);
  const sweep = (order % 2 ? DRIFT : -DRIFT) * RAD;
  const held = best(
    [place.side, -place.side].flatMap((side) =>
      ANGLES.flatMap((angle) =>
        PITCHES.flatMap((pitch) =>
          FOVS.map((fov) =>
            weigh({
              yaw: place.yaw + Math.PI - side * angle * RAD,
              pitch: pitch * RAD,
              fov,
              sweep,
            }),
          ),
        ),
      ),
    ),
  );
  if (track[0]!.length < 2) return held[0]!;
  return best([
    ...held.slice(0, FINALISTS),
    ...held
      .slice(0, FINALISTS)
      .flatMap((c) =>
        ORBITS.map((turn) => weigh({ yaw: c.yaw, pitch: c.pitch, fov: c.fov, sweep: turn * RAD })),
      ),
  ])[0]!;
}
