import { Vector3, type Quaternion } from "three/webgpu";
import { clamp } from "#/math.ts";
import { SHAFT } from "#/effects/beams.ts";
import { GLOW } from "#/effects/glows.ts";
import { BEHIND, JET } from "#/effects/kit.ts";
import { outlined, ring } from "#/effects/outline.ts";
import { HEAD, LINE, type Knot } from "#/effects/strokes.ts";
import { ease, mix } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { groundAt, lastShotOf, type Shot, type SimEvent } from "#/sim/index.ts";
import { gain, xyz } from "#/vec.ts";
import { Cracks } from "./cracks.ts";
import { poised } from "./props.ts";
import { Showpiece, type Round, type Scene } from "./showpiece.ts";
import { Spouts } from "./spouts.ts";

const HEART = 9.5;
const SHIPS = 6;
const MIDDLE = (SHIPS - 1) / 2;
const SHIP = { size: 1.5, sunk: 5, reach: 34, turn: 0.25, bulk: 7 };
const GUN: V = [0, 0.72, 2.9];
const BOW: V = [0, 0.1, 2.5];
const HAUL = { from: 2, long: 10, taut: 13, pull: 5, loose: 41, gone: 8, knots: 20, thick: 0.34 };
const RISE = { up: 6, over: 5, rest: 7, nose: 0.9 };
const LIGHT = { back: 1.8, rear: 0.14 };
const HEAVY = { back: 7, rear: 0.36 };
const JOLT = { in: 1.5, out: 7 };
const AIM = { lead: 17, wide: 12, ring: 17, close: 7 };
const FLIGHT = 3;
const BLIND = 80;
const STREAK = { r: 1.7, hang: 3, least: 30, wide: 3.4, long: 9, smoke: 42, flame: 8 };
const ANCHOR = { fall: 4, drop: 52, tall: 32, wide: 12.6, sunk: 4, back: 9, keep: 14, gone: 13 };
const FAN = { apart: 0.42, far: 17, tall: 31, r: 3, life: 50 };
const DIVE = { wait: 22, step: 1.6, long: 13, nose: 0.75 };
const FIRE: V = [3.4, 1.75, 0.6];
const SMOKE: V = [0.62, 0.58, 0.54];
const DOWN = new Vector3(0, -1, 0);

interface Ship {
  n: number;
  round: Round;
  berth: Vector3;
  floor: number;
  deep: number;
  born: number;
  aim: Vector3;
  kicked: number;
  heavy: boolean;
  lost: number;
  dived: boolean;
}

interface Pose {
  at: Vector3;
  q: Quaternion;
}

interface Shell {
  n: number;
  from: Vector3;
  to: Vector3;
  pace: number;
  long: number;
  born: number;
}

interface Blow {
  at: number;
  heart: Vector3;
  foot: Vector3;
  way: Vector3;
  low: boolean;
  lee: Vector3 | null;
}

const level = (v: Vector3): Vector3 => new Vector3(v.x, 0, v.z).normalize();
const on = ({ at, q }: Pose, [x, y, z]: V): Vector3 =>
  new Vector3(x, y, z).multiplyScalar(SHIP.size).applyQuaternion(q).add(at);
const knots = (many: number, at: (u: number) => Vector3): Knot[] =>
  Array.from({ length: many }, (_, i) => {
    const { x, y, z } = at(i / (many - 1));
    return { x, y, z, run: i * 2 };
  });

export class Kedge extends Showpiece {
  private readonly cracks = new Cracks(this.kit);
  private readonly dust = new Spouts(this.kit);
  private ships: Ship[] = [];
  private shells: Shell[] = [];
  private blow: Blow | null = null;
  private beat = 0;
  private fires = -1;

  override takes({ spec }: Shot): boolean {
    return spec.look !== "beam";
  }

  override open(): void {
    this.ships = [];
    this.shells = [];
    this.blow = null;
    this.fires = -1;
  }

  private heart({ f, foe }: Scene): Vector3 {
    return foe
      ? new Vector3(foe.x, foe.y + HEART, foe.z)
      : new Vector3(f.x + Math.sin(f.yaw) * BLIND, f.y + HEART, f.z + Math.cos(f.yaw) * BLIND);
  }

  private berth({ f }: Scene, n: number): Vector3 {
    const [x = 0, , z = 0] = f.action?.spawns?.[n]?.from ?? [];
    const [c, e] = [Math.cos(f.yaw), Math.sin(f.yaw)];
    return new Vector3(f.x - c * x + e * z, f.y, f.z + e * x + c * z);
  }

  override fired(s: Scene, r: Round): void {
    if (r.look === "drone") return this.hoist(s, r);
    const ship = r.look === "beam" && this.nearest(r.from);
    if (!ship) return;
    const muzzle = on(this.pose(ship, 1), GUN);
    ship.kicked = this.beat;
    this.volleys.hold(r.flight.id, muzzle.clone().sub(r.flight.now));
    this.kit.glows.add(GLOW.star, {
      at: xyz(muzzle),
      size: 7,
      color: this.kit.sides.tone(s.f.team, 4, 0.5),
      life: 5,
      hold: 0.4,
    });
  }

  private nearest(at: Vector3): Ship | undefined {
    const gap = ({ berth }: Ship): number => berth.distanceTo(at);
    return this.ships.reduce<Ship | undefined>(
      (a, b) => (a && gap(a) <= gap(b) ? a : b),
      undefined,
    );
  }

  private hoist(s: Scene, round: Round): void {
    const { kit } = this;
    const { stage } = s.w;
    const berth = round.flight.now.clone();
    const { x, y, z } = berth;
    const floor = groundAt(stage, x, z, y);
    const near = y - floor < SHIP.reach;
    const wait = Math.floor(Math.abs(round.n - MIDDLE));
    this.ships.push({
      n: round.n,
      round,
      berth,
      floor,
      deep: near ? floor - SHIP.sunk : y - SHIP.reach,
      born: this.beat + wait,
      aim: this.heart(s).sub(berth).normalize(),
      kicked: -99,
      heavy: false,
      lost: -1,
      dived: !near,
    });
    if (near) kit.after(wait + 1, () => this.breach(s, [x, floor, z], 25, 2.8));
  }

  private breach({ w: { stage } }: Scene, at: V, tall: number, r: number): void {
    this.dust.add(stage, { at, tall, r, life: 14 + tall * 0.6, dirt: this.kit.dust, thick: 1.5 });
    this.kit.skirt(at, 4 + tall * 0.3, { stage, tall: 1 + tall * 0.06, alpha: 0.6, life: 28 });
  }

  private salvo(s: Scene, ship: Ship): void {
    const { kit } = this;
    const { stage } = s.w;
    const muzzle = on(this.pose(ship, 1), GUN);
    const dir = ship.aim;
    if (this.fires < this.beat) {
      this.fires = this.beat;
      kit.lamps.flash([s.f.x, s.f.y + 18, s.f.z], [1, 0.72, 0.42], 260, 10);
      kit.quake(s.f.x, s.f.y, s.f.z, 3.4, s.f.slot);
    }
    ship.kicked = this.beat;
    ship.heavy = true;
    const shell = {
      n: ship.n,
      from: muzzle,
      to: muzzle.clone(),
      pace: 0,
      long: Infinity,
      born: this.beat,
    };
    this.shells.push(shell);
    this.lead(s, shell);
    const at = xyz(muzzle);
    kit.glows.add(GLOW.star, {
      at: xyz(muzzle.clone().addScaledVector(dir, 3)),
      size: 8,
      color: [3.6, 2.6, 1.4],
      life: 3,
      hold: 0.5,
    });
    kit.sparks(at, 9, 3.6, { way: xyz(dir), spread: 0.42, size: 0.22, life: 16 });
    const lit = kit.lit(stage, ...at);
    for (let i = 0; i < 5; i++) {
      const off = kit.around();
      const pace = kit.r(1.5, 0.5);
      kit.clouds.add({
        at: xyz(muzzle.clone().addScaledVector(dir, i * 1.6)),
        vel: [
          dir.x * pace + off[0] * 0.5,
          dir.y * pace + Math.abs(off[1]) * 0.3,
          dir.z * pace + off[2] * 0.5,
        ],
        size: kit.r(3.6, 2.4),
        grow: 0.11,
        life: kit.r(46, 32),
        tint: SMOKE,
        alpha: 0.62,
        drag: 0.84,
        from: 3,
        lit,
        rush: 1.4,
        tilt: 3,
      });
    }
  }

  override struck(s: Scene, e: SimEvent): void {
    const { foe, f, w } = s;
    if (this.blow || this.fires < 0 || foe?.slot !== e.a || foe.hitstop <= 0) return;
    const { kit } = this;
    const heart = new Vector3(foe.x, foe.y + HEART, foe.z);
    const floor = groundAt(w.stage, foe.x, foe.z, foe.y + 3);
    const low = foe.y - floor < HEART;
    const way = level(new Vector3(foe.x - f.x, 0, foe.z - f.z));
    this.blow = {
      at: this.beat,
      heart,
      foot: new Vector3(foe.x, low ? floor : foe.y - 6, foe.z),
      way,
      low,
      lee: null,
    };
    const at = xyz(heart);
    kit.glows.add(GLOW.star, {
      at: xyz(heart.clone().addScaledVector(way, 4)),
      size: 34,
      color: [4.4, 3.9, 3],
      life: 5,
      hold: 0.5,
      front: -BEHIND * 2,
    });
    for (const q of this.shells)
      kit.sparks(at, 10, 5, {
        way: xyz(heart.clone().sub(q.from).normalize()),
        spread: 0.22,
        color: kit.sides.tone(f.team, 3, 0.5),
        size: 0.32,
        life: 28,
        stretch: 3.4,
      });
    kit.lamps.flash([at[0], at[1] + 10, at[2]], [1, 0.88, 0.7], 900, 14);
    kit.quake(...at, 3.8, f.slot);
  }

  override grounded(_s: Scene, e: SimEvent, r: Round): boolean {
    if (r.look !== "lance" || this.blow) return r.look === "lance";
    const ship = this.nearest(r.from);
    const shell = this.shells.find((q) => q.n === ship?.n);
    if (shell) this.stop(shell, new Vector3(e.x, e.y, e.z));
    return false;
  }

  private stop(q: Shell, at: Vector3): void {
    q.to.copy(at);
    q.long = q.from.distanceTo(at);
  }

  private lead(s: Scene, q: Shell): void {
    q.to.copy(this.heart(s));
    q.pace = q.from.distanceTo(q.to) / FLIGHT;
  }

  override spent(_s: Scene, r: Round): void {
    const ship = this.ships.find((q) => q.round === r);
    if (ship && this.fires < 0) ship.lost = this.beat;
  }

  private bite(s: Scene, { foot, way, low, lee }: Blow): void {
    const { kit } = this;
    const { stage } = s.w;
    const p = xyz(foot.clone().addScaledVector(lee ?? way, ANCHOR.back));
    kit.quake(...p, 3.2, s.f.slot);
    if (!low) return;
    this.cracks.add(stage, p, 26, 1.9, 100);
    kit.skirt(p, 32, { stage, tall: 5, alpha: 0.75, life: 46 });
    const turn = Math.atan2(way.x, way.z);
    for (let i = 0; i < SHIPS; i++) {
      const off = i - MIDDLE;
      const [c, e] = [Math.sin(turn - off * FAN.apart), Math.cos(turn - off * FAN.apart)];
      const far = FAN.far * kit.r(1.12, 0.94);
      const [x, z] = [foot.x + c * far, foot.z + e * far];
      const at: V = [x, groundAt(stage, x, z, foot.y + 5), z];
      kit.after(1 + i, () =>
        this.dust.add(stage, {
          at,
          tall: FAN.tall - 2.6 * Math.abs(off),
          r: FAN.r,
          life: FAN.life,
          lean: [c * 0.24, e * 0.24],
          dirt: kit.dust,
          thick: 1.5,
        }),
      );
    }
  }

  override tick(s: Scene): void {
    this.beat++;
    this.cracks.tick();
    this.dust.tick();
    const now = this.since(s);
    if (now >= HAUL.taut && !this.ships.length) this.stir(s, now === HAUL.taut);
    for (const q of this.ships) this.sail(s, q);
    this.ships = this.ships.filter(
      (q) =>
        (q.lost < 0 || this.beat - q.lost < HAUL.gone) &&
        (this.fires < 0 || this.beat - this.fires < DIVE.wait + q.n * DIVE.step + DIVE.long),
    );
    const { blow } = this;
    for (const q of this.shells) {
      const age = this.beat - q.born;
      if (q.long < Infinity) continue;
      if (blow) this.stop(q, blow.heart);
      else if (age < FLIGHT) this.lead(s, q);
      else if (age > STREAK.flame) q.long = q.pace * age;
    }
    this.shells = this.shells.filter((q) => this.beat - q.born < STREAK.smoke);
    if (!blow) return;
    const t = this.beat - blow.at;
    if (t === ANCHOR.fall) this.bite(s, blow);
    if (t > ANCHOR.keep + ANCHOR.gone) this.blow = null;
  }

  override solid(x: number, y: number, z: number): boolean {
    return this.ships.some((q) => {
      const { at } = this.pose(q, 1);
      return Math.hypot(x - at.x, y - at.y, z - at.z) < SHIP.bulk;
    });
  }

  private stir(s: Scene, first: boolean): void {
    const { kit } = this;
    const { stage } = s.w;
    for (let n = 0; n < SHIPS; n++) {
      const { x, y, z } = this.berth(s, n);
      const floor = groundAt(stage, x, z, y + 3);
      if (y - floor > SHIP.reach / 2) continue;
      const at: V = [x, floor, z];
      if (first)
        kit.marks.ring({
          at,
          size: 2.4,
          grow: 1.1,
          color: kit.sides.tone(s.f.team, 1.8, 0.25),
          alpha: 0.95,
          life: 14,
          hold: 0.5,
        });
      kit.puffs(at, 2, { stage, size: 1.5, speed: 0.35, up: 0.3, alpha: 0.55, life: 18 });
    }
  }

  private sail(s: Scene, q: Ship): void {
    const { kit } = this;
    if (this.fires < 0) q.aim.lerp(this.heart(s).sub(q.berth).normalize(), SHIP.turn).normalize();
    const age = this.beat - q.born;
    const pose = this.pose(q, 1);
    const { x, y, z } = pose.at;
    if (age > 2 && age < 26 && !q.dived)
      for (let i = 0; i < 2; i++)
        kit.glows.add(GLOW.streak, {
          at: [x + kit.r(2.6), y - 1.4, z + kit.r(3.6)],
          vel: [0, -0.2, 0],
          size: 0.13,
          color: kit.wet([x, q.floor, z]) ? [1.7, 1.85, 1.9] : gain(kit.dust, 1.5),
          life: 20,
          fall: 0.06,
          stretch: 2.4,
          hold: 0.8,
          floor: q.floor,
        });
    const left = lastShotOf(q.round.flight.spec) - q.round.flight.age;
    if (left === FLIGHT - 1 && q.lost < 0) this.salvo(s, q);
    if (this.fires < 0 && left < AIM.lead)
      kit.glows.add(GLOW.orb, {
        at: xyz(on(pose, GUN)),
        size: 2 + 5 * (1 - left / AIM.lead) ** 2,
        color: kit.sides.tone(s.f.team, 2.4, 0.4),
        life: 2,
        alpha: 0.85,
        hold: 0.6,
      });
    if (this.fires < 0 || q.dived || y > q.floor + 1) return;
    q.dived = true;
    this.breach(s, [x, q.floor, z], 11, 2);
  }

  private pose(q: Ship, alpha: number): Pose {
    const now = this.beat + alpha - 1;
    const t = now - q.born;
    const rest = ease((t - RISE.up) / RISE.rest);
    const down =
      this.fires < 0
        ? 0
        : clamp((now - this.fires - DIVE.wait - q.n * DIVE.step) / DIVE.long, 0, 1);
    const since = now - q.kicked;
    const { back, rear } = q.heavy ? HEAVY : LIGHT;
    const jolt =
      since < JOLT.in ? Math.max(0, since / JOLT.in) : Math.exp((JOLT.in - since) / JOLT.out);
    const high =
      mix(q.deep, q.berth.y + RISE.over, 1 - (1 - clamp(t / RISE.up, 0, 1)) ** 2) -
      RISE.over * rest +
      0.5 * Math.sin(now * 0.07 + q.n * 1.9) * rest;
    const at = new Vector3(q.berth.x, mix(high, q.deep, down * down), q.berth.z);
    at.addScaledVector(q.aim, -back * jolt);
    const pitch = clamp(
      Math.asin(clamp(q.aim.y, -1, 1)) * rest * (1 - down) +
        RISE.nose * (1 - rest) +
        rear * jolt -
        DIVE.nose * ease(down * 2),
      -1.3,
      1.3,
    );
    const dir = level(q.aim).multiplyScalar(Math.cos(pitch)).setY(Math.sin(pitch));
    return { at, q: poised(new Vector3(0, 1, 0).addScaledVector(dir, -dir.y), dir) };
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.cracks.draw(alpha);
    this.dust.draw(alpha, eye);
    this.ropes(s, alpha);
    for (const q of this.ships) this.ship(s, q, alpha);
    for (const q of this.shells) this.streak(s, q, alpha);
    this.reticle(s, alpha);
    if (this.blow) this.anchor(s, this.blow, alpha, eye);
  }

  private ship(s: Scene, q: Ship, alpha: number): void {
    const pose = this.pose(q, alpha);
    const left = q.lost < 0 ? 1 : 1 - (this.beat - q.lost + alpha - 1) / HAUL.gone;
    if (left <= 0.02 || pose.at.y < q.deep + 0.2) return;
    this.volleys.prop("drone", s.f.team, pose.at, pose.q, SHIP.size * left);
    this.kit.beams.jet(
      on(pose, [0, -0.6, 0]),
      DOWN,
      0.42 * SHIP.size * left,
      2.6 * SHIP.size * left,
      JET,
      q.n,
    );
  }

  private ropes(s: Scene, alpha: number): void {
    const now = this.since(s);
    const t = now + alpha - 1;
    const fade = 1 - ease((t - HAUL.loose) / HAUL.gone);
    if (now < HAUL.from || fade <= 0.01) return;
    const { stage } = s.w;
    const hand = s.actor.point("palm");
    const tone = this.kit.sides.tone(s.f.team, 1.6, 0.15);
    const taut = ease((t - HAUL.taut) / HAUL.pull);
    for (let n = 0; n < SHIPS; n++) {
      const ship = this.ships.find((q) => q.n === n);
      if (this.ships.length && !ship) continue;
      const end = ship ? on(this.pose(ship, alpha), BOW) : this.berth(s, n);
      if (!ship) end.y = groundAt(stage, end.x, end.z, end.y + 3);
      const out = ship ? 1 : ease((t - HAUL.from) / HAUL.long);
      const slack = ship ? 0 : 1 - taut;
      const hum = ship ? 0.7 * Math.exp(-0.22 * (this.beat - ship.born + 2)) : 0;
      const droop = ship ? 0.8 + 9 * (1 - fade) : 0;
      const side = new Vector3(end.z - hand.z, 0, hand.x - end.x).normalize();
      const rope = knots(HAUL.knots, (v) => {
        const u = v * out;
        const at = hand.clone().lerp(end, u);
        const bow = Math.sin(Math.PI * u);
        at.addScaledVector(side, slack * 1.6 * bow * Math.sin(u * 11 + n * 2 - t * 0.3));
        at.y += hum * Math.sin(u * Math.PI * 3) * Math.cos(now * 2.4) - droop * bow;
        if (slack > 0) {
          const lies = groundAt(stage, at.x, at.z, at.y + 2) + 0.3;
          at.y = mix(at.y, mix(lies, at.y, Math.max(0, 1 - u * 3.4) ** 2), slack);
        }
        return at;
      });
      this.kit.strokes.line(
        LINE.rope,
        0.2,
        rope,
        tone,
        () => HAUL.thick,
        () => fade,
      );
    }
  }

  private reticle(s: Scene, alpha: number): void {
    const { mark } = s;
    if (this.fires >= 0 || !mark) return;
    const { kit } = this;
    const heart = mark.at.clone().setY(mark.at.y + HEART);
    const tone = kit.sides.tone(s.f.team, 1.7, 0.2);
    let ready = 0;
    for (const q of this.ships) {
      const { spec, age } = q.round.flight;
      const u = 1 - (lastShotOf(spec) - age - alpha + 1) / AIM.lead;
      if (u <= 0 || q.lost >= 0) continue;
      ready = Math.max(ready, u);
      const muzzle = on(this.pose(q, alpha), GUN);
      const way = heart.clone().sub(muzzle).normalize();
      const [across] = [new Vector3(way.z, 0, -way.x).normalize()];
      const a = ((q.n + 0.5) / SHIPS) * Math.PI * 2;
      const off = AIM.wide * (1 - ease(u * 1.2));
      const to = heart
        .clone()
        .addScaledVector(across, Math.cos(a) * off)
        .setY(heart.y + Math.sin(a) * off * 0.7);
      kit.strokes.line(
        LINE.ray,
        0.2,
        knots(2, (v) => muzzle.clone().lerp(to, v)),
        tone,
        () => mix(0.14, 0.42, u),
        () => 0.2 + 0.7 * u,
        () => u * u,
      );
    }
    if (ready <= 0) return;
    const facing = heart
      .clone()
      .sub(new Vector3(s.f.x, s.f.y + HEART, s.f.z))
      .normalize();
    kit.strokes.line(
      LINE.ray,
      0.3,
      outlined(ring, xyz(heart), xyz(facing), mix(AIM.ring, AIM.close, ease(ready * 1.2)), 0, 48),
      tone,
      () => 0.42,
      () => ready ** 0.7,
      () => ready * 0.8,
    );
  }

  private streak(s: Scene, q: Shell, alpha: number): void {
    const { kit } = this;
    const t = Math.max(0, this.beat - q.born + alpha - 1);
    const way = q.to.clone().sub(q.from).normalize();
    const long = Math.min(q.long, q.pace * t);
    const tip = q.from.clone().addScaledVector(way, long);
    const seed = (q.n + 0.5) / SHIPS;
    const tail = Math.max(0, t - STREAK.hang) * Math.max(STREAK.least, q.pace);
    const ship = this.ships.find((o) => o.n === q.n);
    if (ship && t < STREAK.flame) {
      const muzzle = on(this.pose(ship, alpha), GUN);
      const left = 1 - t / STREAK.flame;
      kit.beams.put(
        xyz(muzzle),
        xyz(muzzle.clone().addScaledVector(way, 17 * left ** 0.6)),
        2.1 * left ** 0.5,
        FIRE,
        SHAFT.fire,
        0.8,
        seed,
      );
    }
    if (long < 1) return;
    if (long - tail > 1) {
      kit.beams.put(
        xyz(q.from.clone().addScaledVector(way, tail)),
        xyz(tip),
        STREAK.r,
        kit.sides.tone(s.f.team, 2.6, 0.45),
        SHAFT.bolt,
        1,
        seed,
      );
      if (long < q.long)
        kit.strokes.head(
          HEAD.shell,
          tip,
          way,
          STREAK.wide,
          STREAK.long,
          kit.sides.tone(s.f.team, 1.6),
          1,
          1,
          { lag: 0.5 },
        );
    }
    const old = t / STREAK.smoke;
    kit.strokes.line(
      LINE.smoke,
      seed,
      knots(14, (u) => q.from.clone().addScaledVector(way, u * long)),
      SMOKE,
      () => 0.9 + 2.2 * old ** 0.6,
      (u) => clamp(1 - old, 0, 1) * (1 - u) ** 0.8 * Math.min(1, t / 3),
    );
  }

  private anchor(s: Scene, b: Blow, alpha: number, eye: Vector3): void {
    const { kit } = this;
    b.lee ??= level(b.heart.clone().sub(eye));
    const t = this.beat - b.at + alpha - 1;
    const fall = clamp(t / ANCHOR.fall, 0, 1);
    const after = t - ANCHOR.fall;
    const k = Math.min(1, t / 2) * (1 - ease((t - ANCHOR.keep) / ANCHOR.gone));
    if (k <= 0.01) return;
    const at = b.foot.clone().addScaledVector(b.lee, ANCHOR.back);
    at.y += ANCHOR.tall / 2 - ANCHOR.sunk + (1 - fall * fall) * ANCHOR.drop;
    if (after > 0) at.y += 1.6 * Math.exp(-after * 0.35) * Math.sin(after * 1.6);
    const tone = kit.sides.tone(s.f.team, 1.7, 0.25);
    const sign = (grown: number, seen: number, heat: number): void =>
      kit.strokes.head(
        HEAD.anchor,
        at,
        DOWN,
        ANCHOR.wide * grown,
        (ANCHOR.tall / 2) * grown,
        tone,
        seen,
        heat,
      );
    sign(1, k, 1);
    const u = after / 11;
    if (u > 0 && u < 1) sign(1 + 0.5 * (1 - (1 - u) ** 2), 0.55 * (1 - u), 0.2);
    const top = at.clone().setY(at.y + ANCHOR.tall * 0.47);
    kit.strokes.line(
      LINE.bead,
      0.3,
      knots(12, (v) => top.clone().setY(top.y + v * 44)),
      tone,
      () => 0.9,
      (v) => k * (1 - v) ** 1.2,
      () => 0.7,
    );
  }

  override clear(): void {
    this.open();
    this.cracks.clear();
    this.dust.clear();
  }
}
