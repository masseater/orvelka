import { Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ST, meleeOf, type Fighter, type Shot, type World } from "#/sim/index.ts";
import type { Base, Body } from "./body.ts";
import { ease, settle } from "./keyframes.ts";
import { SIDE, chain, type Side } from "./leg.ts";
import type { ShowName } from "./show-kit.ts";

type Spot = readonly [out: number, up: number, fore: number];
interface Hang {
  at: Spot;
  pole: Spot;
  palm: Spot;
  curl: number;
  flex?: number;
  foe?: number;
}
type Swing = readonly [wind: Hang, hit: Hang, lag?: number];

const hang = (
  at: Spot,
  pole: Spot,
  palm: Spot,
  curl: number,
  more: Pick<Hang, "flex" | "foe"> = {},
): Hang => ({ at, pole, palm, curl, ...more });
const OUT: Spot = [0.75, 1, -0.3];
const REST = {
  idle: hang([5.9, 0.9, 0.5], [0.6, 1, -0.35], [-0.7, 0, 0.7], 0.42),
  swept: hang([6.2, 1.9, -5.2], [0.9, 0.9, 0.5], [-0.6, -0.8, 0], 0.8),
  lifted: hang([7.4, 4.6, -2.2], [0.8, 0.8, -0.4], [-0.6, -0.7, 0.3], 0.3),
  low: hang([6.8, -0.8, 1.6], [0.7, 1, -0.2], [-0.8, -0.4, 0.3], 0.5),
  shield: hang([2.7, 1.3, 5.4], [1, 0.75, -0.1], [-0.5, 0, 0.85], 0.1, { flex: 0.7 }),
  limp: hang([6.4, -1.6, -2.4], [0.8, 0.5, -0.6], [-0.7, -0.5, 0], 0.55),
  high: hang([3.4, 9.2, -0.6], [1, 0.2, -0.2], [-1, 0, 0.2], 1.2),
  folded: hang([2.7, -0.6, -4.6], [0.5, 0.3, -1], [-1, 0, 0], 0.9),
} as const;
const COCKED = hang([4.6, 3.4, -4.6], [1, 0.6, -0.3], [-0.6, -0.8, 0], 1.3);
const LEVEL = hang([4.6, 2.2, 5.1], [0.9, 1, -0.2], [0, -1, 0], -0.05, { flex: 1 });
const CROSS: Swing = [COCKED, hang([2, 0.2, 8], OUT, [0, -1, 0], 1.3, { foe: 1 }), 5];
const CLAP: Swing = [
  hang([9.4, 1.8, 0.4], OUT, [-1, 0, 0.2], 0),
  hang([2, 0, 7], [1, 0.7, 0], [-1, 0, 0], 0.25, { foe: 0.9 }),
];
const SLAM: Swing = [
  hang([2, 8.6, -2.6], [1, 0.1, -0.4], [-1, 0, 0], 1.3),
  hang([1.5, -2.2, 7], [1, 0.8, 0], [-1, 0, 0], 1.3, { foe: 0.8 }),
];
const LIFT: Swing = [
  hang([4.2, -4.2, 1.4], [1, 0.3, -0.5], [-0.4, 0, 1], 0.2),
  hang([2, 6.4, 5.4], [1, 0.4, -0.2], [-0.4, 0.8, 0.3], 0.5, { foe: 0.4 }),
];
const WHEEL: Swing = [
  hang([7, 2.4, -3.6], OUT, [0, -1, 0], 1),
  hang([9.4, 1, 1.4], [0.3, 1, 0], [0, 0, 1], 0.7),
];
const GRAB: Swing = [
  hang([5.4, 2, 3.4], OUT, [-1, 0, 0.3], -0.1),
  hang([2.1, 0.6, 6.4], [1, 0.7, 0], [-1, 0, 0], 0.95, { foe: 0.9 }),
];
const HOLD = hang([1.5, 2.8, 3.9], [0.15, 1, 0], [0, -1, 0], 1.1);
const STRIKES: Record<string, readonly Swing[]> = {
  n: [CROSS, CLAP, CROSS, LIFT, SLAM],
  f: [CROSS, CROSS, CLAP],
  s: [WHEEL, CLAP, CROSS, SLAM, CROSS],
  d: [GRAB],
  rush: [CROSS, CLAP, LIFT, CROSS, CLAP, SLAM, CROSS],
  lift: [LIFT],
  drag: [GRAB],
  slam: [GRAB, [GRAB[1], HOLD], [HOLD, hang([7.8, 3.2, 5], OUT, [0, -1, 0], 0.1)]],
};
const DEEDS: Record<string, Swing> = {
  "davit.main": [COCKED, CROSS[1], 0],
  "davit.sub": [COCKED, hang([9, 2, 2.4], OUT, [-1, 0, 0], 0)],
  "davit.spshot": [COCKED, hang([6.4, 7, 3], OUT, [0, -1, 0], 0.2)],
  "davit.spshot.back": [COCKED, CROSS[1]],
  "davit.spmelee": [REST.shield, REST.shield],
  "davit.spmelee.side": WHEEL,
  "davit.cs": [LEVEL, LEVEL],
  "davit.shot": [GRAB[1], GRAB[1]],
  "davit.super": [REST.high, REST.high],
  "davit.b": SLAM,
};
const SHOWS: Record<ShowName, Hang> = {
  enter: REST.idle,
  win: REST.high,
  lose: REST.limp,
  fall: REST.limp,
  burst: REST.high,
};
const BOTH = ["L", "R"] as const;
const AXES = ["x", "y", "z"] as const;
const NIL = 0.0001;
const HAND = 3;
const HOME = 1 / 26;
const BERTH = 12;
const FAR = 80;
const SOLE = 1.7;
const CREASE = 1.25;
const REACH = 2.1;
const TRIES = 20;
const CHASE = 0.3;
const TWIST = 0.4;
const KEEN = 0.5;
const EBB = 0.94;
const GIRTH = [0.74, 1.36, 1] as const;
interface Solid {
  a: Vector3;
  b: Vector3;
  r: number;
  jib: boolean;
}
const SOLIDS: readonly { bone: string; a: Spot; b: Spot; r: number; jib: boolean }[] = [
  { bone: "chest", a: [0, 0.5, 0.1], b: [0, 1.7, 0.1], r: 1.95, jib: false },
  { bone: "chest", a: [-0.8, 1.5, -0.1], b: [0.8, 1.5, -0.1], r: 1.42, jib: true },
  { bone: "head", a: [0, 0.4, 0], b: [0, 0.7, -0.9], r: 1.05, jib: true },
  { bone: "pauldron", a: [0.3, 0.2, 0], b: [1.2, 0.1, 0], r: 1.28, jib: true },
  { bone: "pauldron", a: [1.5, -0.3, 0], b: [1.45, -1.6, 0], r: 0.95, jib: false },
  { bone: "shoulder", a: [0, -0.4, 0], b: [0.1, -2, 0], r: 0.6, jib: true },
  { bone: "elbow", a: [0.1, -0.3, 0], b: [0.1, -1.8, 0], r: 0.9, jib: true },
  { bone: "wrist", a: [0.1, -0.3, 0], b: [0, -1.7, 0], r: 0.7, jib: false },
  { bone: "pelvis", a: [0, 0.3, 0], b: [0, -0.7, 0], r: 1, jib: false },
  { bone: "skirtS", a: [0.3, -0.2, 0], b: [0.3, -1.9, 0], r: 0.85, jib: false },
  { bone: "skirtF", a: [0.4, -0.4, 0.2], b: [0.4, -1.6, 0.2], r: 0.45, jib: false },
  { bone: "hip", a: [0.1, -0.7, 0], b: [0.1, -2.8, 0], r: 1.1, jib: false },
  { bone: "knee", a: [0.05, 0.4, 0.4], b: [0.05, -2.8, 0.1], r: 1, jib: false },
  { bone: "ankle", a: [0, -0.5, -0.4], b: [0, -0.6, 1.4], r: 0.7, jib: false },
];
const ONE = new Vector3(1, 1, 1);
const AHEAD = new Vector3(1, -FAR, 4.5);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

const lerp = (a: Spot, b: Spot, k: number): Spot => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const blend = (a: Hang, b: Hang, k: number): Hang => ({
  at: lerp(a.at, b.at, k),
  pole: lerp(a.pole, b.pole, k),
  palm: lerp(a.palm, b.palm, k),
  curl: a.curl + (b.curl - a.curl) * k,
  flex: (a.flex ?? 0) * (1 - k) + (b.flex ?? 0) * k,
  foe: (a.foe ?? 0) * (1 - k) + (b.foe ?? 0) * k,
});
const turnOf = (m: Matrix4): Quaternion => new Quaternion().setFromRotationMatrix(m);
const flat = (v: Vector3, side: Side): Vector3 => (side === "R" ? v.setX(-v.x) : v);
const spun = (axis: Vector3, a: number): Quaternion => new Quaternion().setFromAxisAngle(axis, a);

const nearest = (
  p: Vector3,
  q: Vector3,
  a: Vector3,
  b: Vector3,
  out: Vector3,
): [t: number, far: number] => {
  const [u, v, w] = [q.clone().sub(p), b.clone().sub(a), p.clone().sub(a)];
  const [uu, uv, vv, uw, vw] = [u.dot(u), u.dot(v), v.dot(v), u.dot(w), v.dot(w)];
  const flatness = uu * vv - uv * uv;
  const first = flatness > 1e-6 ? clamp((uv * vw - vv * uw) / flatness, 0, 1) : 0.5;
  const s = clamp((uv * first + vw) / vv, 0, 1);
  const t = clamp((uv * s - uw) / uu, 0, 1);
  out.copy(p).addScaledVector(u, t).sub(a).addScaledVector(v, -s);
  const far = out.length();
  if (far > 1e-4) out.divideScalar(far);
  else out.set(0.7, 0.7, 0);
  return [t, far];
};

interface Boom {
  side: Side;
  davit: Bone;
  crane: Bone;
  claw: Bone;
  talon: Bone;
  barb: Bone;
  thumb: Bone;
  root: Vector3;
  long: number;
  fore: number;
  now: Vector3;
  v: Vector3;
  pole: Vector3;
  off: Vector3;
  lean: Vector3;
  palm: Vector3;
  curl: number;
  flex: number;
  foe: number;
  near: number;
  twist: number;
  k: number;
  gone: boolean;
  from: Vector3;
  way: Vector3;
}
interface Scene {
  show: { name: ShowName; t: number } | null;
  limp: number;
  mark: Vector3 | null;
  ahead: number;
  heat: number;
}

export class Davits {
  private readonly body: Body;
  readonly list: readonly Boom[];
  docked: Side[] = [];
  left: Side[] = [];
  private readonly owned = new Map<number, Side>();
  private mark: Vector3 | null = null;
  private pace = { ahead: 0, vy: 0 };
  private t = 0;

  constructor(body: Body) {
    this.body = body;
    const {
      rest,
      rig: { bones: b },
    } = body;
    this.list = BOTH.map((n) => ({
      side: n,
      davit: b[`davit${n}`]!,
      crane: b[`crane${n}`]!,
      claw: b[`claw${n}`]!,
      talon: b[`talon${n}`]!,
      barb: b[`barb${n}`]!,
      thumb: b[`thumb${n}`]!,
      root: flat(rest[`davit${n}`]!.clone(), n),
      long: rest[`crane${n}`]!.length(),
      fore: rest[`claw${n}`]!.length(),
      now: new Vector3(...REST.idle.at),
      v: new Vector3(),
      off: new Vector3(),
      lean: new Vector3(),
      pole: new Vector3(...REST.idle.pole),
      palm: new Vector3(...REST.idle.palm),
      curl: 0.4,
      flex: 0,
      foe: 0,
      near: 0,
      twist: 0,
      k: 0,
      gone: false,
      from: new Vector3(),
      way: new Vector3(0, 0, 1),
    }));
  }

  private watch(w: World, f: Fighter): void {
    const live = w.shots.filter(
      (s: Shot) => !s.dead && s.owner === f.slot && s.spec.look === "claw",
    );
    const [sn, cs] = [Math.sin(f.yaw), Math.cos(f.yaw)];
    const ids = new Set(live.map((s) => s.id));
    for (const id of this.owned.keys()) if (!ids.has(id)) this.owned.delete(id);
    for (const s of live)
      if (!this.owned.has(s.id))
        this.owned.set(s.id, (s.x - f.x) * cs - (s.z - f.z) * sn >= 0 ? "L" : "R");
    for (const x of this.list) {
      const s = live.findLast((q) => this.owned.get(q.id) === x.side);
      if (s && !x.gone) this.left.push(x.side);
      if (s) {
        x.from.set(s.x, s.y, s.z);
        x.way.set(s.vx, s.vy, s.vz);
        if (x.way.lengthSq() < 0.01) x.way.set(sn, 0, cs);
        x.way.normalize();
        x.k = 1;
      }
      x.gone = !!s;
    }
  }

  private pick(f: Fighter, x: Boom, o: Scene): { goal: Hang; stiff: number } {
    if (o.show)
      return {
        goal:
          o.show.name === "enter"
            ? blend(REST.folded, REST.idle, ease((o.show.t - 8) / 22))
            : SHOWS[o.show.name],
        stiff: 9,
      };
    if (o.limp > 0.5 || f.state === ST.down || f.state === ST.knock)
      return { goal: REST.limp, stiff: 8 };
    if (f.meleeKey) {
      const { stages } = meleeOf(f)!;
      const stage = stages[Math.min(f.meleeStage, stages.length - 1)]!;
      const list = STRIKES[f.meleeKey] ?? STRIKES["n"]!;
      const swing = list[Math.min(f.meleeStage, list.length - 1)]!;
      if (f.meleePhase === 0) return { goal: blend(REST.swept, swing[0], 0.6), stiff: 16 };
      return this.strike(
        swing,
        f.moveFrame,
        stage.start,
        stage.active,
        x.side,
        f.meleeStage % 2 === 1,
      );
    }
    const swing =
      f.action && (DEEDS[f.action.id] ?? DEEDS[f.action.id.split(".").slice(0, 2).join(".")]);
    if (f.action && swing)
      return this.strike(
        swing,
        f.moveFrame,
        f.action.blow?.start ?? f.action.start,
        f.action.blow?.active ?? 8,
        x.side,
        false,
      );
    if (f.state === ST.guard || f.state === ST.guardHit) return { goal: REST.shield, stiff: 20 };
    if (f.state === ST.stagger || f.state === ST.stun || f.state === ST.recoil)
      return { goal: REST.limp, stiff: 14 };
    if (f.state === ST.land || f.state === ST.slide) return { goal: REST.low, stiff: 15 };
    if (!f.grounded)
      return {
        goal: blend(REST.lifted, REST.swept, clamp(Math.hypot(f.vx, f.vz) / 2.4, 0, 1)),
        stiff: 11,
      };
    return {
      goal: blend(REST.idle, REST.swept, clamp((Math.hypot(f.vx, f.vz) - 0.6) / 2, 0, 1)),
      stiff: 11,
    };
  }

  private strike(
    [wind, hit, lag = 0]: Swing,
    at: number,
    start: number,
    active: number,
    side: Side,
    swap: boolean,
  ): { goal: Hang; stiff: number } {
    const late = (side === "R") !== swap ? lag : 0;
    const t = at - late;
    const go = start - 4;
    if (t < go) return { goal: wind, stiff: 18 };
    const back = ease((t - start - active - 6) / 14);
    const again = lag && active > 20 ? Math.max(0, Math.sin(((t - start) * Math.PI) / 5)) : 0;
    const goal = blend(blend(hit, wind, again * 0.7), REST.idle, back);
    return {
      goal: {
        ...goal,
        foe: t < start + Math.max(4, active > 20 ? active : 0) ? (goal.foe ?? 0) : 0,
      },
      stiff: back > 0 ? 14 : 26,
    };
  }

  tick(w: World, f: Fighter, o: Scene, still: boolean, jumped: boolean): void {
    this.docked = [];
    this.left = [];
    this.mark = o.mark && (this.mark && !jumped ? this.mark.lerp(o.mark, CHASE) : o.mark.clone());
    this.watch(w, f);
    if (jumped) this.left = [];
    if (!still) this.t += 1 / 60;
    const [da, dy] = [clamp(o.ahead - this.pace.ahead, -2, 2), clamp(f.vy - this.pace.vy, -2, 2)];
    this.pace = { ahead: o.ahead, vy: f.vy };
    for (const x of this.list) {
      if (!x.gone && x.k > 0 && !still) {
        x.k = Math.max(0, x.k - HOME);
        if (!x.k) {
          this.docked.push(x.side);
          x.v.y -= 14;
          x.v.z -= 10;
        }
      }
      if (jumped && !x.gone) x.k = 0;
      const { goal, stiff } = this.pick(f, x, o);
      if (still && !jumped) continue;
      const sway = SIDE[x.side] * 0.9;
      const at = new Vector3(...goal.at).add(
        new Vector3(
          0.12 * Math.sin(this.t * 1.3 + sway),
          0.26 * Math.sin(this.t * 1.9 + sway),
          0.14 * Math.sin(this.t * 1.1 + sway),
        ),
      );
      if (jumped) {
        x.now.copy(at);
        x.v.set(0, 0, 0);
      } else {
        x.v.z -= da * 3.4;
        x.v.y -= dy * 2.6;
        for (const a of AXES) {
          const [d, v] = settle(x.now[a] - at[a], x.v[a], stiff, 0.9);
          x.now[a] = at[a] + d;
          x.v[a] = v;
        }
      }
      const rate = jumped ? 1 : Math.min(0.6, stiff / 60);
      x.pole.lerp(new Vector3(...goal.pole), rate);
      x.palm.lerp(new Vector3(...goal.palm), rate);
      x.curl += (goal.curl - x.curl) * rate;
      x.flex += ((goal.flex ?? 0) - x.flex) * rate;
      x.foe += ((goal.foe ?? 0) - x.foe) * (jumped ? 1 : goal.foe ? 0.3 : 0.25);
    }
  }

  pose(floor: number): void {
    const root = this.body.rig.bones["root"]!;
    root.updateMatrix();
    const world = root.matrix.clone().multiply(chain(this.body.rig.bones["chest"]!, new Matrix4()));
    const inv = world.clone().invert();
    const solids = this.solids(inv.clone().multiply(root.matrix));
    const up = Y.clone().transformDirection(inv);
    const raise = this.body.raised(this.body.rig.bones["chest"]!);
    for (const x of this.list) {
      const rise = flat(up.clone(), x.side);
      const low = (v: Vector3): number =>
        floor + SOLE - flat(v.clone(), x.side).applyMatrix4(world).y;
      const lift = (v: Vector3): Vector3 =>
        flat(flat(v.clone(), x.side).applyQuaternion(raise), x.side);
      const goal = lift(x.now.clone().sub(x.root)).add(x.root);
      if (this.mark && x.foe > 0.02) {
        const at = flat(this.mark.clone().applyMatrix4(inv), x.side);
        const way = at.clone().sub(x.root);
        const far = way.length();
        at.addScaledVector(way, -Math.min(HAND, far * 0.6) / Math.max(0.01, far))
          .add(new Vector3(1.1, 0, 0))
          .max(AHEAD);
        x.near += ((1 - ease((far - 20) / 8)) * ease((way.z - 2) / 5) - x.near) * 0.25;
        goal.lerp(at, x.foe * x.near);
      }
      this.bend(
        x,
        { goal, pole: lift(x.pole), palm: lift(x.palm) },
        solids.map((q) => ({
          a: flat(q.a.clone(), x.side),
          b: flat(q.b.clone(), x.side),
          r: q.r,
          jib: q.jib,
        })),
        rise,
        low,
      );
      this.grasp(x);
      x.crane.scale.setScalar(x.gone ? NIL : 1);
    }
  }

  private solids(home: Matrix4): Solid[] {
    const { bones } = this.body.rig;
    return SOLIDS.flatMap(({ bone, a, b, r, jib }) =>
      (bones[bone] ? [""] : BOTH).map((side) => {
        const m = home.clone().multiply(chain(bones[`${bone}${side}`]!, new Matrix4()));
        const put = (v: Spot): Vector3 =>
          new Vector3(side === "R" ? -v[0] : v[0], v[1], v[2]).applyMatrix4(m);
        return { a: put(a), b: put(b), r, jib };
      }),
    );
  }

  private bend(
    x: Boom,
    { goal, pole, palm: face }: Record<"goal" | "pole" | "palm", Vector3>,
    solids: readonly Solid[],
    rise: Vector3,
    low: (v: Vector3) => number,
  ): void {
    const { long, fore, root } = x;
    const least = Math.sqrt(long ** 2 + fore ** 2 - 2 * long * fore * Math.cos(CREASE));
    const [way, elbow, wrist, tip, push] = [
      new Vector3(),
      new Vector3(),
      new Vector3(),
      new Vector3(),
      new Vector3(),
    ];
    let out = 0;
    const solve = (): void => {
      way.copy(goal).sub(root);
      const far = clamp(way.length(), least, (long + fore) * 0.985);
      way.normalize();
      const along = (long ** 2 - fore ** 2 + far ** 2) / (2 * far);
      out = Math.sqrt(Math.max(0, long ** 2 - along ** 2));
      pole.addScaledVector(way, -pole.dot(way));
      if (pole.lengthSq() < 1e-4) pole.copy(Y).addScaledVector(way, -way.y);
      pole.normalize();
      elbow.copy(root).addScaledVector(way, along).addScaledVector(pole, out);
      wrist.copy(root).addScaledVector(way, far);
      tip.copy(wrist).sub(elbow).normalize().multiplyScalar(REACH).add(wrist);
    };
    const [aim, lean0] = [goal.clone(), pole.clone().normalize()];
    goal.add(x.off);
    pole.copy(lean0).add(x.lean);
    solve();
    for (let n = 0; n < TRIES; n++) {
      const [lean, shift] = [new Vector3(), new Vector3()];
      const shove = (part: number, t: number, by: Vector3): void => {
        if (part === 0) lean.addScaledVector(by, t);
        else {
          lean.addScaledVector(by, part === 1 ? 1 - t : 0);
          shift.addScaledVector(by, part === 1 ? 0.3 + 0.7 * t : 1);
        }
      };
      [
        [root, elbow],
        [elbow, wrist],
        [wrist, tip],
      ].forEach(([p, q], part) => {
        for (const o of solids) {
          if (part === 0 && !o.jib) continue;
          const [t, far] = nearest(p!, q!, o.a, o.b, push);
          const deep = GIRTH[part]! + o.r - far;
          if (deep > 0) shove(part, t, push.multiplyScalar(deep * 0.6));
        }
        for (const [t, v] of [
          [0, p!],
          [1, q!],
        ] as const) {
          const under = low(v) - (part === 2 && t ? 0.6 : 0);
          if (under > 0 && !(part === 0 && !t))
            shove(part, t, push.copy(rise).multiplyScalar(under * 0.6));
          const cross = GIRTH[part]! - v.x;
          if (cross > 0 && part) shove(part, t, push.set(cross * 0.6, 0, 0));
        }
      });
      if (lean.lengthSq() + shift.lengthSq() < 1e-4) break;
      goal.copy(wrist).add(shift);
      pole.multiplyScalar(Math.max(out, 0.5)).add(lean);
      solve();
    }
    x.off.lerp(goal.sub(aim), KEEN).multiplyScalar(EBB);
    x.lean.lerp(pole.clone().sub(lean0), KEEN).multiplyScalar(EBB);
    const hinge = way.clone().cross(pole).normalize();
    const hung = (dir: Vector3): Quaternion => {
      const y = dir.normalize().negate();
      return turnOf(new Matrix4().makeBasis(hinge, y, hinge.clone().cross(y)));
    };
    const upper = hung(elbow.clone().sub(root));
    const lower = hung(wrist.clone().sub(elbow));
    const palm = face.applyQuaternion(lower.clone().invert());
    const off = Math.atan2(palm.z, -palm.x) - x.twist;
    x.twist += clamp(
      Math.atan2(Math.sin(off), Math.cos(off)) * 0.5 * Math.hypot(palm.x, palm.z),
      -TWIST,
      TWIST,
    );
    this.set(x, x.davit, upper);
    this.set(x, x.crane, upper.clone().invert().multiply(lower));
    this.set(x, x.claw, spun(Y, x.twist).multiply(spun(Z, x.flex)));
    x.crane.position.copy(this.body.rest[`crane${x.side}`]!);
  }

  private set(x: Boom, bone: Bone, q: Quaternion): void {
    bone.quaternion.copy(q);
    if (x.side === "R") bone.quaternion.set(q.x, -q.y, -q.z, q.w);
  }

  private grasp(x: Boom): void {
    this.set(x, x.talon, spun(Z, -x.curl));
    this.set(x, x.barb, spun(Z, -x.curl * 1.2));
    this.set(x, x.thumb, spun(Z, x.curl * 0.5));
  }

  seat(base: Base): void {
    if (!this.list.some((x) => !x.gone && x.k > 0)) return;
    const world = this.body.planted(base);
    for (const x of this.list) {
      if (x.gone || x.k <= 0) continue;
      const arm = world.clone().multiply(chain(x.davit, new Matrix4()));
      const dock = x.crane.position.clone().applyMatrix4(arm);
      const u = 1 - ease(1 - x.k);
      const seated = turnOf(arm).multiply(x.crane.quaternion);
      const mouth = Y.clone().applyQuaternion(seated).multiplyScalar(-BERTH).add(dock);
      const from = x.from.clone().sub(dock).clampLength(0, FAR).add(dock);
      from.lerp(mouth, 1 - ease(from.distanceTo(dock) / BERTH / 2));
      const [leg, last] = [from.clone().lerp(mouth, 1 - u), mouth.clone().lerp(dock, 1 - u)];
      const at = leg.clone().lerp(last, 1 - u);
      const home = last.sub(leg).normalize();
      at.y += 5 * u * Math.sin(u * Math.PI);
      const side = Math.abs(home.y) > 0.95 ? Z.clone() : Y.clone();
      const right = home.clone().cross(side).normalize();
      const fly = turnOf(new Matrix4().makeBasis(right, home, right.clone().cross(home)));
      const turn = seated.slerp(fly, ease(u * 5));
      new Matrix4()
        .compose(at, turn, ONE)
        .premultiply(arm.invert())
        .decompose(x.crane.position, x.crane.quaternion, new Vector3());
    }
  }

  thrust(side: Side): number {
    const { gone, k } = this.list[side === "L" ? 0 : 1]!;
    return gone || k <= 0 ? 0 : 0.35 + 0.65 * Math.sin(k * Math.PI);
  }
}
