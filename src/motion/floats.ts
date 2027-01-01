import { Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { clamp } from "#/math.ts";
import { share, type MechModel } from "#/mech/index.ts";
import {
  aimedAt,
  alive,
  bySlot,
  detachedAt,
  surfaceAt,
  type Fighter,
  type Shot,
  type World,
} from "#/sim/index.ts";
import type { Base, Body } from "./body.ts";
import { ease, mix, settle } from "./keyframes.ts";
import type { Heft, Reacher, Rim, Slung } from "./lead.ts";
import { SIDE, chain, type Side } from "./leg.ts";
import type { Pose } from "./pose.ts";

interface Wing {
  side: Side;
  bone: Bone;
  arm: Bone;
  screw: Bone | undefined;
  pivot: Vector3;
  mouth: Vector3;
  tilt: number;
  rock: number;
  rockV: number;
  kick: number;
  kickV: number;
  k: number;
  goal: Vector3;
  off: Vector3;
  v: Vector3;
  look: Quaternion;
  bank: number;
  shaft: Vector3;
  held: Quaternion;
  hull: Quaternion;
  slung: boolean;
  aside: number;
}

const BOTH = ["L", "R"] as const;
const X = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);
const SHUT = -1.72;
const SNAP = 0.34;
const INWARD = 0.17;
const OUTWARD = 0.34;
const STATION = { wide: 30, high: 11, fore: 4 };
const OUT = 1 / 14;
const HOME = { brisk: 12, calm: 34, pace: 7 };
const PREY = "outrigger.spshot";
const SLUNG = { out: 1 / 6, home: 1 / 8, short: 2.4, pinch: 1.35 };
const ROUND = { out: 1.4, up: 0.8 };
const NEAR = 9;
const SLIDE = 1.5;
const HULL = 3.5;

const struck = (f: Fighter, foe: Fighter, aside: number): Vector3 => {
  const at = new Vector3(foe.x, foe.y + 9, foe.z);
  return at.addScaledVector(
    new Vector3(f.x, f.y + 10, f.z).sub(at).normalize().applyAxisAngle(UP, aside),
    SLUNG.short,
  );
};
const turnOf = (m: Matrix4): Quaternion => new Quaternion().setFromRotationMatrix(m);

function hulled(model: MechModel, name: string): Quaternion {
  const parent = model.bones.find((b) => b.name === name)?.parent;
  const turn = model.craft?.pose[name]?.turn;
  const base = parent ? hulled(model, parent) : new Quaternion();
  return parent && turn ? base.multiply(new Quaternion(...turn)) : base;
}

function heading(way: Vector3, roll: number): Quaternion {
  const y = way.clone().negate();
  const z = UP.clone().addScaledVector(way, -way.y);
  if (z.lengthSq() < 1e-4) z.set(1, 0, 0);
  z.normalize().applyAxisAngle(way, roll);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(y.clone().cross(z), y, z));
}

export class Floats implements Reacher {
  private readonly body: Body;
  readonly list: readonly Wing[];
  docked: Side[] = [];
  left: Side[] = [];
  private heft: Heft = {};
  private pace = { ahead: 0, vy: 0 };
  private t = 0;
  private spin = 0;
  private wide = STATION.wide;

  constructor(body: Body) {
    this.body = body;
    const { bones, model } = body.rig;
    this.list = BOTH.map((side) => ({
      side,
      bone: bones[`float${side}`]!,
      arm: bones[`elbow${side}`]!,
      screw: bones[`screw${side}`],
      pivot: body.rest[`float${side}`]!.clone(),
      mouth: new Vector3(...model.muzzles[`gun${side}`]!.at),
      tilt: 0,
      rock: 0,
      rockV: 0,
      kick: 0,
      kickV: 0,
      k: 0,
      goal: new Vector3(),
      off: new Vector3(),
      v: new Vector3(),
      look: new Quaternion(),
      bank: 0,
      shaft: (body.rest[`screw${side}`] ?? UP).clone().normalize(),
      held: new Quaternion(),
      slung: false,
      aside: 0,
      hull: hulled(model, `float${side}`),
    }));
  }

  private of(side: Side): Wing {
    return this.list[side === "L" ? 0 : 1]!;
  }

  get away(): number {
    return Math.max(this.list[0]!.k, this.list[1]!.k);
  }

  head(side: Side): { bone: string; at: Vector3; bend: boolean } | null {
    const g = this.heft[side];
    return g === "bow" || g === "beam"
      ? { bone: `float${side}`, at: this.of(side).mouth.clone(), bend: g === "bow" }
      : null;
  }

  long(side: Side): number {
    const { pivot, mouth } = this.of(side);
    return this.heft[side] === "beam"
      ? -pivot.y - mouth.y - this.body.rest[`wrist${side}`]!.length()
      : 0;
  }

  extra(side: Side): number {
    return this.heft[side] === "wall" ? HULL : 0;
  }

  jut(): number {
    return 0;
  }

  edge(side: Side): Rim | null {
    const g = this.heft[side];
    if (!g) return null;
    const { x, y } = this.of(side).mouth;
    return g === "bow"
      ? { bone: `@float${side}`, root: [x, y + 1, -1.1], tip: [x, y + 1, 1.1] }
      : { bone: `@float${side}`, root: [x, y + 4.6, 0], tip: [x, y - 0.3, 0] };
  }

  private spread(f: Fighter): boolean {
    const a = f.action;
    return a?.id === "outrigger.super" && f.moveFrame >= 13 && f.moveFrame < a.total - 20;
  }

  private home(f: Fighter, x: Wing): number {
    if (x.slung) return SLUNG.home;
    const far = Math.hypot(x.goal.x - f.x, x.goal.y - f.y, x.goal.z - f.z);
    return (
      1 / (f.action || f.meleeKey ? HOME.brisk : clamp(far / HOME.pace, HOME.brisk, HOME.calm))
    );
  }

  private reach(f: Fighter): number {
    const a = f.action;
    if (a?.id !== "outrigger.super") return STATION.wide;
    return a.spawns?.find((s) => s.at >= f.moveFrame && s.from[0] > 0)?.from[0] ?? STATION.wide;
  }

  tick(
    w: World,
    f: Fighter,
    { heft, sling = [] }: Slung,
    { ahead, heat, way }: { ahead: number; heat: number; way: Vector3 | null },
    still: boolean,
    jumped: boolean,
  ): void {
    this.heft = heft ?? {};
    this.docked = [];
    this.left = [];
    const spread = this.spread(f);
    const firing = f.action?.id === "outrigger.super";
    const hunters = w.shots.filter(
      (s) => !s.dead && s.owner === f.slot && s.source === PREY && s.spec.kind === "drone",
    );
    if (!still) {
      this.t += 1 / 60;
      this.wide = jumped ? STATION.wide : mix(this.wide, this.reach(f), 0.24);
    }
    const [da, dy] = [ahead - this.pace.ahead, f.vy - this.pace.vy];
    this.pace = { ahead, vy: f.vy };
    for (const [i, x] of this.list.entries()) {
      const lag = x.side === "L" ? 0.88 : 1.12;
      const out = sling.includes(x.side);
      const hunter = hunters[i];
      const sent = spread || !!hunter;
      if (jumped)
        Object.assign(x, { rock: 0, rockV: 0, kick: 0, kickV: 0, k: +sent, slung: false });
      if (out)
        Object.assign(x, {
          slung: true,
          aside: sling.length > 1 ? -SIDE[x.side] * SLUNG.pinch : 0,
        });
      if (hunter) this.stalk(w, x, hunter, still, jumped);
      else if (spread || x.slung || !x.k)
        this.station(w, f, x, {
          firing: firing || x.slung,
          still,
          jumped,
          line: firing ? way : null,
        });
      if (still) continue;
      x.rockV += clamp(da, -2.4, 2.4) * 0.85 * lag - clamp(dy, -2.4, 2.4) * 0.7 * lag;
      [x.rock, x.rockV] = settle(x.rock, x.rockV, 6.4 * lag, 0.24);
      x.rock = clamp(x.rock, -0.5, 0.5);
      [x.kick, x.kickV] = settle(x.kick, x.kickV, 15, 0.6);
      const was = x.k;
      x.k = clamp(x.k + (out ? SLUNG.out : sent ? OUT : -this.home(f, x)), 0, 1);
      if (!was && x.k > 0) this.left.push(x.side);
      if (was > 0 && !x.k) {
        this.docked.push(x.side);
        x.slung = false;
        x.rockV -= 2.4;
        x.kickV += 9;
      }
    }
    this.recoil(w, f);
    if (!still) this.spin += 0.05 + 0.75 * clamp(heat, 0, 1);
  }

  private recoil(w: World, f: Fighter): void {
    for (const e of w.events) {
      if (e.t !== "shoot" || e.a !== f.slot || e.v) continue;
      const near = this.list.map((x) => Math.hypot(e.x - this.at(x).x, e.z - this.at(x).z));
      const x = this.list[near[0]! <= near[1]! ? 0 : 1]!;
      if (Math.min(near[0]!, near[1]!) > NEAR + 4) continue;
      const big = /shell|lance/.test(e.s)
        ? 1.9
        : /laser/.test(e.s)
          ? 1.2
          : /torpedo|float/.test(e.s)
            ? 0
            : 1;
      x.kickV += 26 * big;
      x.rockV += 1.3 * big;
    }
  }

  private at(x: Wing): Vector3 {
    return x.k > 0.5 ? x.goal : new Vector3().setFromMatrixPosition(x.bone.matrixWorld);
  }

  private stalk(w: World, x: Wing, s: Shot, still: boolean, jumped: boolean): void {
    if (still && !jumped) return;
    const prey = bySlot(w, s.target);
    const way = prey
      ? new Vector3(prey.x - s.x, prey.y + 9.5 - s.y, prey.z - s.z).normalize()
      : new Vector3(Math.sin(s.length), 0, Math.cos(s.length));
    x.look.slerp(heading(way, x.bank), jumped ? 1 : 0.4);
    const drift = s.vx * way.z - s.vz * way.x;
    x.bank += (clamp(drift * 0.3, -0.7, 0.7) - x.bank) * 0.14;
    x.off.set(0, 0, 0);
    x.v.set(0, 0, 0);
    x.goal.set(s.x, s.y, s.z).sub(x.mouth.clone().applyQuaternion(x.look));
  }

  private station(
    w: World,
    f: Fighter,
    x: Wing,
    {
      firing,
      still,
      jumped,
      line,
    }: { firing: boolean; still: boolean; jumped: boolean; line: Vector3 | null },
  ): void {
    if (still && !jumped) return;
    const foe = w.fighters.find((o) => o.slot === aimedAt(f) && alive(o));
    const yaw = foe ? Math.atan2(foe.x - f.x, foe.z - f.z) : f.yaw;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const mouth =
      x.slung && foe
        ? struck(f, foe, x.aside)
        : new Vector3(
            ...detachedAt(w, f, [-SIDE[x.side] * this.wide, STATION.high, STATION.fore], {
              live: !!foe,
              x: foe?.x ?? 0,
              z: foe?.z ?? 0,
            }),
          );
    if (!firing)
      mouth.y = Math.max(
        mouth.y + 0.5 * Math.sin(this.t * 1.9 + SIDE[x.side]),
        surfaceAt(w.stage, mouth.x, mouth.z) + 4,
      );
    const way = foe
      ? new Vector3(foe.x, foe.y + 9.5, foe.z).sub(mouth).normalize()
      : new Vector3(s, 0, c);
    const beam = w.shots.find(
      (q) =>
        !q.dead &&
        q.owner === f.slot &&
        q.spec.kind === "laser" &&
        Math.hypot(q.x - mouth.x, q.z - mouth.z) < NEAR,
    );
    if (beam) way.set(beam.vx, beam.vy, beam.vz).normalize();
    else if (line) way.copy(line).normalize();
    x.look.slerp(heading(way, x.bank), jumped ? 1 : beam ? 0.9 : line ? 0.6 : 0.3);
    const goal = mouth.sub(x.mouth.clone().applyQuaternion(x.look));
    if (jumped) {
      x.off.set(0, 0, 0);
      x.v.set(0, 0, 0);
    } else {
      const move = goal.clone().sub(x.goal).clampLength(0, 8);
      x.off.addScaledVector(move, firing ? -0.02 : -0.14);
      for (const a of ["x", "y", "z"] as const)
        [x.off[a], x.v[a]] = settle(x.off[a], x.v[a], firing ? 20 : 8, 0.72);
      x.off.clampLength(0, 7);
      x.bank += (clamp((move.x * c - move.z * s) * 0.16, -0.55, 0.55) - x.bank) * 0.12;
    }
    x.goal.copy(goal);
  }

  pose(
    p: Pose,
    aim: { R: number; L: number; y: number; p: number; fan: number },
    limp: number,
  ): void {
    const { bones } = this.body.rig;
    const root = bones["root"]!.quaternion;
    const inv = root.clone().invert();
    const front = new Vector3(0, 0, 1)
      .applyQuaternion(turnOf(chain(bones["chest"]!, new Matrix4())))
      .applyQuaternion(root)
      .setY(0);
    const sure = ease((front.length() - 0.2) / 0.4) * (1 - limp);
    front.normalize();
    for (const x of this.list) {
      const m = x.side;
      const arm = turnOf(chain(x.arm, new Matrix4()));
      const sway =
        x.rock +
        0.035 * Math.sin(this.t * 1.7 + SIDE[m] * 1.1) +
        0.02 * Math.sin(this.t * 0.73 + SIDE[m]);
      const way = front.clone().multiplyScalar(Math.cos(sway)).setY(Math.sin(sway));
      const at = aim[m];
      if (at > 0.01) {
        const [y, e] = [aim.y + SIDE[m] * aim.fan, aim.p + x.kick * 0.25];
        way
          .lerp(new Vector3(Math.sin(y) * Math.cos(e), Math.sin(e), Math.cos(y) * Math.cos(e)), at)
          .normalize();
      }
      way.applyQuaternion(inv).applyQuaternion(arm.invert());
      const swing = Math.atan2(-way.z, -way.y);
      const flat = swing > 2 ? swing - Math.PI * 2 : swing;
      const lock = p[m === "R" ? "rf" : "lf"];
      const level = mix(0, clamp(flat, SHUT, 0.06), sure);
      const want =
        lock >= 0 ? mix(level, 0, Math.min(1, lock)) : mix(level, SHUT, Math.min(1, -lock));
      x.tilt += clamp(want - x.tilt, -SNAP, SNAP);
      const free = sure * (1 - Math.min(1, Math.abs(lock)));
      const out =
        clamp(
          Math.asin(clamp(way.x, -1, 1)) * SIDE[m],
          -INWARD,
          OUTWARD * (1 + Math.min(0, x.tilt + 1) * 0.4),
        ) * free;
      x.bone.quaternion
        .setFromAxisAngle(X, x.tilt)
        .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), out * SIDE[m]));
      x.bone.position
        .copy(x.pivot)
        .add(
          new Vector3(0, clamp(x.kick, -0.12, 0.8) * SLIDE, 0).applyQuaternion(x.bone.quaternion),
        );
      this.whirl(x);
    }
  }

  ghost(size: number): void {
    for (const x of this.list) if (x.k > 0.25) x.bone.scale.setScalar(size);
  }

  seat(base: Base): void {
    if (!this.away) return;
    const world = this.body.planted(base);
    for (const x of this.list) {
      if (!x.k) continue;
      const arm = world.clone().multiply(chain(x.arm, new Matrix4()));
      const [from, dock] = [
        x.bone.position.clone().applyMatrix4(arm),
        turnOf(arm).multiply(x.bone.quaternion),
      ];
      const u = ease(x.k);
      const back = new Vector3(0, clamp(x.kick, -0.12, 0.8) * SLIDE * 1.5, 0).applyQuaternion(
        x.look,
      );
      const to = x.goal.clone().add(x.off).add(back);
      const at = from.lerp(to, u);
      const pass = Math.sin(u * Math.PI);
      at.add(new Vector3(ROUND.out * SIDE[x.side] * pass, 0, 0).applyQuaternion(turnOf(arm)));
      at.y += ROUND.up * pass;
      const rise = new Quaternion().setFromAxisAngle(X, -clamp(x.kick, 0, 0.8) * 0.16);
      const pose = new Matrix4()
        .compose(at, dock.slerp(x.look.clone().multiply(rise), ease(u * 1.25)), ONE)
        .premultiply(arm.invert());
      pose.decompose(x.bone.position, x.bone.quaternion, new Vector3());
    }
  }

  cast(): void {
    for (const x of this.list) x.held.copy(turnOf(chain(x.bone, new Matrix4())));
  }

  deck(k: number): void {
    for (const x of this.list) {
      x.bone.quaternion.copy(
        turnOf(chain(x.arm, new Matrix4()))
          .invert()
          .multiply(x.held.slerp(x.hull, share(k))),
      );
      x.bone.position.add(
        new Vector3(0, clamp(x.kick, -0.12, 0.8) * SLIDE * k, 0).applyQuaternion(x.bone.quaternion),
      );
      this.whirl(x);
    }
  }

  private whirl(x: Wing): void {
    x.screw?.quaternion.setFromAxisAngle(x.shaft, this.spin * SIDE[x.side]);
  }

  thrust(side: Side): number {
    const { k } = this.of(side);
    return k <= 0 ? 0 : 0.45 + 0.55 * Math.sin(ease(k) * Math.PI);
  }
}
