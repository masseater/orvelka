import { Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Fighter } from "#/sim/index.ts";
import type { Base, Body } from "./body.ts";
import { ease, mix, settle } from "./keyframes.ts";
import { chain, type Side } from "./leg.ts";

export type Grasp = "fist" | "plug" | "maulX" | "maulZ" | "bow" | "beam" | "wall";
export type Heft = Partial<Record<Side, Grasp>>;
export interface Slung {
  heft?: Heft | undefined;
  sling?: readonly Side[] | undefined;
}
export interface Rim {
  bone: string;
  root: [number, number, number];
  tip: [number, number, number];
}
export interface Reacher {
  head(side: Side): { bone: string; at: Vector3; bend?: boolean } | null;
  long(side: Side): number;
  extra(side: Side): number;
  jut(side: Side): number;
  edge(side: Side): Rim | null;
}
type Spot = "belt" | "gone" | "sole" | "sky" | "foe" | "R" | "L";

interface Place {
  at: Vector3;
  q: Quaternion;
  size: number;
}
interface Block {
  ring: Bone;
  bob: Bone;
  hook: Vector3;
  rush: Vector3;
  push: Vector3;
  way: Vector3;
  v: Vector3;
  local: Vector3;
  spot: Spot;
  k: number;
  rate: number;
  from: Place;
  now: Place;
  out: Vector3;
  back: Vector3;
  flown: boolean;
}
interface Limb {
  a: Vector3;
  b: Vector3;
  r: number;
}

const BOTH = ["L", "R"] as const;
const NAMES = ["A", "B", "C", "D"] as const;
const FORE = [0.873, 0.297, -0.297, -0.873] as const;
const CORNER = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
] as const;
const PULL = 0.05;
const LONG = 1.3;
const TALL = 2.34;
const WAKE = 0.012;
const DAMP = 0.93;
const DOWN = new Vector3(0, -1, 0);
const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);
const MOUTH = new Vector3(0, -5.25, 0.98);
const RATE: Record<Spot, number> = {
  belt: 0.1,
  gone: 1,
  sole: 0.13,
  sky: 0.075,
  foe: 1 / 6,
  R: 0.14,
  L: 0.14,
};
const AHEAD = new Vector3(0, 9, 15);
const SHORT = 2.4;
const BOW = 0.34;

const place = (): Place => ({ at: new Vector3(), q: new Quaternion(), size: 1 });
const copy = (a: Place, b: Place): void => {
  a.at.copy(b.at);
  a.q.copy(b.q);
  a.size = b.size;
};
const around = (a: Vector3, b: Vector3, u: number): Vector3 => {
  const [ra, rb] = [Math.hypot(a.x, a.z), Math.hypot(b.x, b.z)];
  const from = Math.atan2(a.x, a.z);
  const turn = Math.atan2(b.x, b.z) - from;
  const yaw = from + Math.atan2(Math.sin(turn), Math.cos(turn)) * u;
  const low = Math.min(a.y, b.y) < 5 ? 5.2 : 4.4;
  const r = mix(ra, rb, u) + Math.max(1.3, low - Math.min(ra, rb)) * Math.sin(u * Math.PI);
  return new Vector3(Math.sin(yaw) * r, mix(a.y, b.y, u), Math.cos(yaw) * r);
};
const turnOf = (m: Matrix4): Quaternion => new Quaternion().setFromRotationMatrix(m);

export class Lead implements Reacher {
  private readonly body: Body;
  readonly flip: Record<Side, number> = { R: 0, L: 0 };
  private readonly blocks: Block[];
  private readonly hook: Vector3;
  private readonly held: Partial<Record<Side, number>> = {};
  private heft: Heft = {};
  private sling: readonly Side[] = [];
  private mark = AHEAD;
  private turn = 0;
  private turnV = 0;
  private goal = 0;
  private born = false;

  constructor(body: Body) {
    this.body = body;
    const { bones } = body.rig;
    this.hook = body.rest["bobA"]!.clone();
    this.blocks = NAMES.map((n) => ({
      ring: bones[`weight${n}`]!,
      bob: bones[`bob${n}`]!,
      hook: new Vector3(),
      rush: new Vector3(),
      push: new Vector3(),
      way: DOWN.clone(),
      v: new Vector3(),
      local: DOWN.clone(),
      spot: "belt",
      k: 1,
      rate: 1,
      from: place(),
      now: place(),
      out: new Vector3(),
      back: new Vector3(),
      flown: false,
    }));
  }

  reset(): void {
    this.born = false;
  }

  extra(side: Side): number {
    const g = this.heft[side];
    if (!g) return 0;
    const n = this.held[side];
    const there = n === undefined ? 0 : ease(this.blocks[n]!.k);
    return g === "fist" ? mix(0.5 * this.flip[side], 1.1, there) : 0.45 * there;
  }

  jut(side: Side): number {
    const n = this.held[side];
    return this.heft[side] === "plug" && n !== undefined && this.blocks[n]!.spot === side
      ? 1.9 * ease(this.blocks[n]!.k)
      : 0;
  }

  head(side: Side): { bone: string; at: Vector3 } | null {
    const g = this.heft[side];
    return g === "maulX" || g === "maulZ"
      ? { bone: side === "R" ? "gun" : "gunL", at: MOUTH.clone() }
      : null;
  }

  long(side: Side): number {
    return this.head(side) ? this.body.rest["gun"]!.length() + 5.1 : 0;
  }

  edge(side: Side): Rim | null {
    const g = this.heft[side];
    if (!g || this.held[side] === undefined) return null;
    if (g === "fist" && this.flying(this.blocks[this.held[side]]!))
      return { bone: `@bob${NAMES[this.held[side]]!}`, root: [0, -2.3, -0.9], tip: [0, -0.1, 0.9] };
    if (g === "fist") return { bone: `@wrist${side}`, root: [0, -2.1, -1], tip: [0, -2.1, 1.15] };
    const gun = side === "R" ? "@gun" : "@gunL";
    return { bone: gun, root: [0, -3.2, 0.98], tip: [0, -5.8, 0.98] };
  }

  get tethers(): readonly { side: Side; bob: string }[] {
    return BOTH.flatMap((side) => {
      const n = this.held[side];
      return n !== undefined && this.flying(this.blocks[n]!)
        ? [{ side, bob: `@bob${NAMES[n]!}` }]
        : [];
    });
  }

  private flying(o: Block): boolean {
    return o.spot === "foe" || (o.flown && o.k < 1);
  }

  tick(f: Fighter, { heft, sling = [] }: Slung, mark: Vector3 | null, still: boolean): void {
    this.sling = sling;
    this.mark = mark ?? AHEAD;
    const parity = this.bear(f);
    if (((this.goal % 2) + 2) % 2 !== parity)
      this.goal += this.goal + 1 - this.turn <= this.turn - this.goal + 1.001 ? 1 : -1;
    if (!this.born) Object.assign(this, { turn: parity, turnV: 0, goal: parity });
    this.grip(heft ?? {}, parity);
    const plan = this.plan(f);
    this.blocks.forEach((o, i) => this.send(o, plan[i]!, i));
    if (still) return;
    const [x, v] = settle(this.turn - this.goal, this.turnV, 16, 0.72);
    this.turn = this.goal + x;
    this.turnV = v;
    if (Math.abs(this.goal) >= 2 && Math.abs(x) < 0.01) {
      const by = 2 * Math.trunc(this.goal / 2);
      this.goal -= by;
      this.turn -= by;
    }
    for (const o of this.blocks) o.k = Math.min(1, o.k + o.rate);
    for (const s of BOTH)
      this.flip[s] = clamp(this.flip[s] + (this.heft[s] === "fist" ? 0.24 : -0.2), 0, 1);
  }

  private bear(f: Fighter): number {
    const a = f.action;
    if (a?.id === "ballast.spshot.back") return 0;
    if (a?.id === "ballast.spshot" && f.moveFrame >= 2 && f.moveFrame < a.start && f.mode < 2)
      return 1 - f.mode;
    return f.mode === 1 ? 1 : 0;
  }

  private grip(heft: Heft, parity: number): void {
    this.heft = heft;
    for (const s of BOTH) {
      if (!heft[s]) delete this.held[s];
      else this.held[s] ??= (s === "R") === (parity === 0) ? 3 : 0;
    }
  }

  private plan(f: Fighter): Spot[] {
    const a = f.action;
    const home: Spot = f.mode === 2 ? "gone" : "belt";
    if (a?.id === "ballast.spshot.back")
      return NAMES.map((_, i) => (f.moveFrame >= a.start + ((3 - i) % 2) * 3 ? "gone" : "belt"));
    if (a?.dive)
      return NAMES.map(() => (f.moveFrame >= 2 && f.moveFrame < a.total - 14 ? "sole" : home));
    if (a?.id === "ballast.super")
      return NAMES.map((_, i) =>
        f.moveFrame < a.start - 7 + i * 1.6 ? "belt" : f.moveFrame < a.total - 18 ? "sky" : home,
      );
    const out: Spot[] = NAMES.map(() => home);
    for (const s of BOTH) {
      const g = this.heft[s];
      const n = this.held[s];
      if (!g || n === undefined || (g === "fist" && f.mode === 2)) continue;
      out[n] =
        g === "plug" && a && f.moveFrame >= a.start ? "gone" : this.sling.includes(s) ? "foe" : s;
    }
    return out;
  }

  private send(o: Block, to: Spot, i: number): void {
    if (!this.born) Object.assign(o, { spot: to, k: 1 });
    if (o.spot === to) return;
    copy(o.from, o.now);
    o.flown = o.spot === "foe";
    o.back.copy(o.out);
    o.k = 0;
    o.rate = RATE[to];
    if (o.spot === "gone" || (o.spot === "sky" && o.now.size < 0.5)) {
      const yaw = FORE[i]! + Math.PI * this.goal;
      const chest = this.body.rest["pelvis"]!.y + 1;
      o.from.at.set(Math.sin(yaw) * 9, chest + 11, Math.cos(yaw) * 9);
      o.from.q.setFromAxisAngle(new Vector3(0, 1, 0), yaw);
      o.from.size = 0;
      if (to === "belt") Object.assign(o, { rate: 0.075, k: -0.12 * i });
    }
    o.spot = to;
  }

  guns(knock: Record<Side, number>): void {
    const { bones } = this.body.rig;
    for (const [s, gun] of [
      ["R", bones["gun"]],
      ["L", bones["gunL"]],
    ] as const) {
      if (!gun) continue;
      gun.quaternion.setFromAxisAngle(X, Math.PI * ease(this.flip[s]));
      gun.position.y += clamp(knock[s], -0.1, 0.6) * 1.4 * (1 - this.flip[s]);
    }
  }

  private limbs(world: Matrix4): Limb[] {
    const { bones } = this.body.rig;
    const at = (n: string): Vector3 =>
      new Vector3().applyMatrix4(chain(bones[n]!, new Matrix4())).applyMatrix4(world);
    return BOTH.flatMap((s) => {
      const [hip, knee, ankle] = [at(`hip${s}`), at(`knee${s}`), at(`ankle${s}`)];
      return [
        { a: hip, b: knee, r: 1.5 },
        { a: knee, b: ankle, r: 1.6 },
      ];
    });
  }

  private yield(o: Block, limb: Limb): void {
    const { a, b, r } = limb;
    const u = b.clone().sub(a);
    const w = o.hook.clone().sub(a);
    const [uu, du, dw, uw] = [u.dot(u), o.way.dot(u), o.way.dot(w), u.dot(w)];
    const den = uu - du * du;
    let s = den > 1e-3 ? clamp((du * uw - uu * dw) / den, 0, TALL) : TALL / 2;
    const t = clamp((s * du + uw) / uu, 0, 1);
    s = clamp(t * du - dw, 0.6, TALL);
    const tip = o.way.clone().multiplyScalar(s).add(o.hook);
    const gap = tip.clone().sub(u.multiplyScalar(t).add(a));
    const far = gap.length();
    if (far >= r || far < 1e-3) return;
    o.way.copy(tip.addScaledVector(gap, (r - far) / far).sub(o.hook)).normalize();
  }

  private rest(o: Block, floor: number, feet: Vector3): void {
    const rise = floor + 0.46 - o.hook.y;
    if (o.way.y * TALL >= rise || rise > 0) return;
    const y = Math.max(-1, rise / TALL);
    const flat = o.way.clone().setY(0);
    if (flat.lengthSq() < 0.04) flat.copy(feet).setY(0);
    o.way.copy(
      flat
        .normalize()
        .multiplyScalar(Math.sqrt(1 - y * y))
        .setY(y),
    );
  }

  hang(base: Base, floor: number, still: boolean, jumped: boolean): void {
    const { bones } = this.body.rig;
    const root = bones["root"]!;
    root.updateMatrix();
    const world = new Matrix4()
      .makeRotationY(base.yaw)
      .setPosition(base.x, base.y, base.z)
      .multiply(root.matrix);
    const rail = world.clone().multiply(chain(bones["rail"]!, new Matrix4()));
    const limbs = this.limbs(world);
    const feet = new Vector3(0, -1, 0).transformDirection(rail);
    const swing = clamp(Math.abs(this.goal - this.turn), 0, 1);
    const flare = 0.62 * Math.sin(swing * Math.PI);
    const fresh = !this.born || jumped;
    this.born = true;
    const frames = this.blocks.map((o, i) => {
      const yaw = FORE[i]! + Math.PI * this.turn;
      o.ring.rotation.set(0, yaw, 0);
      const frame = rail.clone().multiply(new Matrix4().makeRotationY(yaw));
      const q = turnOf(frame);
      const hook = this.hook.clone().applyMatrix4(frame);
      const old = o.way.clone();
      if (fresh) {
        o.way.copy(DOWN);
        old.copy(DOWN);
        for (const v of [o.v, o.rush, o.push]) v.set(0, 0, 0);
      } else if (!still) {
        const move = hook.clone().sub(o.hook);
        o.push.lerp(move.clone().sub(o.rush).clampLength(0, 0.3), 0.55);
        o.rush.copy(move);
        const force = new Vector3(0, -PULL, 0).sub(o.push).addScaledVector(move, -WAKE);
        force.addScaledVector(o.way, -force.dot(o.way));
        o.v
          .addScaledVector(force, 1 / LONG)
          .multiplyScalar(DAMP)
          .clampLength(0, 0.4);
        o.way.add(o.v).normalize();
      }
      o.hook.copy(hook);
      for (const limb of limbs) this.yield(o, limb);
      this.rest(o, base.y + floor, feet);
      o.local.copy(o.way).applyQuaternion(q.clone().invert());
      return { q, old };
    });
    const home = this.blocks.filter((o) => o.spot === "belt");
    const mean = home.reduce((sum, o) => sum + o.local.x, 0) / Math.max(1, home.length);
    this.blocks.forEach((o, i) => {
      const e = o.local;
      const { q, old } = frames[i]!;
      const raw = Math.atan2(e.z, -e.y);
      const out = Math.max(
        raw < -2.2 ? 1.5 : clamp(raw, -0.04, 1.5),
        flare > 0.01 ? flare * 1.35 : -1,
      );
      const room = 0.05 + Math.max(0, Math.sin(out)) * 0.25;
      const x = clamp(clamp(mean, -0.36, 0.36) + clamp(e.x - mean, -room, room), -0.5, 0.5);
      const rest = Math.sqrt(1 - x * x);
      e.set(x, -Math.cos(out) * rest, Math.sin(out) * rest);
      const fixed = e.clone().applyQuaternion(q);
      if (!still && !fresh) o.v.copy(fixed).sub(old).clampLength(0, 0.4);
      o.way.copy(fixed);
      o.bob.quaternion.setFromUnitVectors(DOWN, e);
      o.bob.position.copy(this.hook);
      o.bob.scale.setScalar(o.spot === "belt" && o.k >= 1 ? 1 : 0.0001);
    });
  }

  thud(v: number): void {
    for (const [i, o] of this.blocks.entries()) {
      const yaw = FORE[i]! + Math.PI * this.turn;
      const out = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).applyQuaternion(
        turnOf(chain(this.body.rig.bones["rail"]!, new Matrix4())),
      );
      o.v.addScaledVector(out, Math.min(0.17, v * 0.05) * (1 + 0.16 * Math.sin(i * 2.4)));
    }
  }

  seat(floor: number): void {
    const root = this.body.rig.bones["root"]!;
    root.updateMatrix();
    this.blocks.forEach((o, i) => {
      const ring = chain(o.ring, new Matrix4());
      const belt = place();
      belt.at.copy(this.hook).applyMatrix4(ring);
      belt.q.copy(turnOf(ring)).multiply(o.bob.quaternion);
      if (o.spot === "belt" && o.k >= 1) return copy(o.now, belt);
      const to =
        o.spot === "belt"
          ? belt
          : o.spot === "gone"
            ? { ...belt, size: 0 }
            : o.spot === "sole"
              ? this.sole(i, root.matrix, floor)
              : o.spot === "sky"
                ? this.sky(o)
                : o.spot === "foe"
                  ? this.foe(o, root.matrix)
                  : this.hand(o.spot);
      const u = o.spot === "sky" ? 1 : ease(o.k);
      const { at, q } = o.now;
      at.copy(
        o.spot === "sky"
          ? to.at
          : this.flying(o)
            ? this.fling(o, to.at, u, root.matrix)
            : around(o.from.at, to.at, u),
      );
      q.copy(o.from.q).slerp(to.q, u);
      o.now.size = o.from.size < 0.5 ? to.size * ease(o.k * 3) : o.spot === "gone" ? 0 : to.size;
      const pose = new Matrix4().compose(at, q, new Vector3(1, 1, 1)).premultiply(ring.invert());
      pose.decompose(o.bob.position, o.bob.quaternion, new Vector3());
      o.bob.scale.setScalar(Math.max(0.0001, o.now.size));
    });
  }

  private foe(o: Block, root: Matrix4): Place {
    const to = place();
    to.at
      .copy(this.mark)
      .addScaledVector(this.mark.clone().setY(0).normalize(), -SHORT)
      .applyMatrix4(root.clone().invert());
    to.q.copy(o.from.q).multiply(new Quaternion().setFromAxisAngle(X, 3 * o.k));
    return to;
  }

  private fling(o: Block, to: Vector3, u: number, root: Matrix4): Vector3 {
    const home = o.spot !== "foe";
    const from = home ? o.back : o.from.at.clone().applyMatrix4(root);
    const end = to.clone().applyMatrix4(root);
    const near = this.sling.length > 1 && o.now.at.x < 0 ? -1 : 1;
    o.out
      .lerpVectors(from, end, u)
      .addScaledVector(X, (home ? -1 : near) * BOW * from.distanceTo(end) * Math.sin(u * Math.PI));
    return o.out.clone().applyMatrix4(root.clone().invert());
  }

  private hand(s: Side): Place {
    const { bones } = this.body.rig;
    const g = this.heft[s] ?? "fist";
    const right = s === "R" ? 1 : -1;
    const to = place();
    if (g === "fist") {
      const hand = chain(bones[`wrist${s}`]!, new Matrix4());
      to.at.set(right * 0.25, -2.05, 1.25).applyMatrix4(hand);
      to.q.copy(turnOf(hand)).multiply(new Quaternion().setFromAxisAngle(X, Math.PI / 2));
      return to;
    }
    const gun = chain(bones[s === "R" ? "gun" : "gunL"]!, new Matrix4());
    const q = turnOf(gun);
    if (g === "plug") to.at.set(0, -4.72, MOUTH.z).applyMatrix4(gun);
    else if (g === "maulX") {
      to.at.copy(MOUTH).addScaledVector(X, -1.33).applyMatrix4(gun);
      q.multiply(new Quaternion().setFromAxisAngle(Z, Math.PI / 2));
    } else {
      to.at.copy(MOUTH).addScaledVector(Z, 1.33).applyMatrix4(gun);
      q.multiply(new Quaternion().setFromAxisAngle(X, Math.PI / 2));
    }
    to.q.copy(q);
    return to;
  }

  private sole(i: number, root: Matrix4, floor: number): Place {
    const { bones } = this.body.rig;
    const drop = new Vector3(0, -this.body.sole, 0);
    const [l, r] = BOTH.map((s) =>
      root.clone().multiply(chain(bones[`ankle${s}`]!, new Matrix4())),
    ) as [Matrix4, Matrix4];
    const mid = drop.clone().applyMatrix4(l).add(drop.clone().applyMatrix4(r)).multiplyScalar(0.5);
    const q = turnOf(l).slerp(turnOf(r), 0.5);
    const [x, z] = CORNER[i]!;
    const up = new Vector3(0, 1, 0).applyQuaternion(q);
    const push = clamp(floor - (mid.y - TALL * Math.max(0.3, up.y)), 0, TALL + 0.6);
    const s = clamp(push / TALL, 0, 1);
    const flat = turnOf(root);
    q.slerp(flat, ease(s * 1.6))
      .multiply(new Quaternion().setFromAxisAngle(X, -z * 0.2 * s))
      .multiply(new Quaternion().setFromAxisAngle(Z, x * 0.2 * s));
    const to = place();
    to.at
      .set(x * (0.64 + 2.5 * s), 0, z * (0.5 + 2.1 * s))
      .applyQuaternion(q)
      .add(mid);
    to.at.y = Math.max(to.at.y + push * 0.2, floor + TALL * 0.98);
    if (s <= 0)
      to.at
        .set(x * 0.64, 0, z * 0.5)
        .applyQuaternion(q)
        .add(mid);
    const inv = root.clone().invert();
    to.at.applyMatrix4(inv);
    to.q.copy(q.premultiply(turnOf(inv)));
    return to;
  }

  private sky(o: Block): Place {
    const to = place();
    const u = clamp(o.k, 0, 1);
    const out = o.from.at.clone().setY(0).normalize();
    to.at
      .copy(o.from.at)
      .addScaledVector(out, 5 * u)
      .add(new Vector3(0, 40 * u * u + 6 * u, 0));
    to.q.copy(o.from.q).multiply(new Quaternion().setFromAxisAngle(X, u * 5));
    to.size = u > 0.94 ? 0 : 1;
    return to;
  }
}
