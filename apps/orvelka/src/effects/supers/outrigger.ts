import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { SHAFT } from "#/effects/beams.ts";
import { WEAVE } from "#/effects/columns.ts";
import { GLOW } from "#/effects/glows.ts";
import { BEHIND, STEAM } from "#/effects/kit.ts";
import { LINE, type Knot } from "#/effects/strokes.ts";
import type { V } from "#/render/index.ts";
import { groundAt, type SimEvent } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { gain, xyz } from "#/vec.ts";
import { Cracks } from "./cracks.ts";
import { Showpiece, type Round, type Scene } from "./showpiece.ts";
import { Spouts } from "./spouts.ts";

const UP = new Vector3(0, 1, 0);
const HULLS = { gunL: { side: "L", x: 0.9 }, gunR: { side: "R", x: -0.9 } } as const;
type Hull = keyof typeof HULLS;
type Gun = Hull | "chest";
const BOTH = ["gunL", "gunR"] as const;
const ALL = ["gunL", "gunR", "chest"] as const;
const CREW = 3;

const LAUNCH = 14;
const SALVO = { wide: 2.4, more: 0.14, fade: 8 };
const GRAND = { chest: 6.6, hull: 4.2, fade: 15 };
const CORE = 0.34;
const LOOSE = { from: 13, ease: 6, tail: 52 };
const PIERCE = { shot: 38, grand: 74, reach: 5 };
const CORD = { from: 12, out: 10, stow: 116, back: 9, sag: 3.4, thick: 0.36, knots: 22, least: 3 };
const PULSE = { lead: 9, long: 0.24 };
const CHARGE = { from: 76, rings: 3, beat: 7 };
const WAKE = { life: 52, step: 0.9, high: 26 };
const SPRAY = { n: 6, first: 9, step: 8.5, pace: 1.5 };
const RUT = { life: 100, long: 58, knots: 12 };
const VENT = { from: 98, to: 130 };
const FIRE: V = [6.4, 3.4, 1.2];
const FLARE: V = [6, 5.2, 4];
const FROST: V = [2.6, 2.5, 2.35];
const MOON: V = [0.86, 0.95, 1];
const FOAM: V = [1.25, 1.25, 1.2];
const SALT: V = [0.98, 0.96, 0.9];

interface Shaft {
  round: Round;
  gun: Gun;
  grand: boolean;
  wide: number;
  hit: number;
  done: number;
}

interface Flash {
  gun: Hull;
  born: number;
  life: number;
  k: number;
}

interface Print {
  x: number;
  y: number;
  z: number;
  age: number;
}

interface Rut {
  pts: Knot[];
  wide: number;
  age: number;
}

const pairOf = (r: Round): number => r.n >> 1;
const fadeOf = ({ grand }: Shaft): number => (grand ? GRAND : SALVO).fade;
const knot = ({ x, y, z }: Vector3, run: number): Knot => ({ x, y, z, run });

export class Outrigger extends Showpiece {
  private readonly cracks = new Cracks(this.kit);
  private readonly dust = new Spouts(this.kit);
  private shafts: Shaft[] = [];
  private flashes: Flash[] = [];
  private ruts: Rut[] = [];
  private prints: Record<Hull, Print[]> = { gunL: [], gunR: [] };
  private whips: Record<Hull, number> = { gunL: -99, gunR: -99 };
  private beat = 0;
  private run = -1;
  private crossed = -99;

  override open(): void {
    this.shafts = [];
    this.flashes = [];
    this.prints = { gunL: [], gunR: [] };
    this.whips = { gunL: -99, gunR: -99 };
    this.run = 0;
  }

  private gunOf({ actor }: Scene, from: Vector3): Gun {
    const near = (gun: Gun): number => actor.point(gun).distanceTo(from);
    return ALL.reduce((a, b) => (near(a) <= near(b) ? a : b));
  }

  private frame(dir: Vector3): [side: Vector3, up: Vector3] {
    const side = new Vector3().crossVectors(UP, dir).normalize();
    return [side, new Vector3().crossVectors(dir, side)];
  }

  override fired(s: Scene, r: Round): void {
    const gun = this.gunOf(s, r.from);
    const grand = r.n >= (s.f.action?.spawns?.length ?? 99) - CREW;
    this.shafts.push({
      round: r,
      gun,
      grand,
      wide: grand ? GRAND[gun === "chest" ? "chest" : "hull"] : SALVO.wide + SALVO.more * pairOf(r),
      hit: -99,
      done: 0,
    });
    if (gun === "chest") this.roar(s, r);
    else this.bark(s, r, gun, grand);
  }

  private bark(s: Scene, r: Round, gun: Hull, grand: boolean): void {
    const { kit } = this;
    const k = grand ? 2.1 : 1 + 0.07 * pairOf(r);
    const { stage } = s.w;
    const { dir } = r.flight;
    const at = xyz(r.from);
    this.flashes.push({ gun, born: this.beat, life: grand ? 8 : 5, k });
    this.whips[gun] = this.beat;
    kit.glows.add(GLOW.star, {
      at: xyz(r.from.clone().addScaledVector(dir, 3 * k)),
      size: 8.5 * k,
      color: FLARE,
      life: 4,
      hold: 0.5,
    });
    kit.glows.add(GLOW.disc, {
      at,
      normal: xyz(dir),
      size: 4 * k,
      grow: 0.8 * k,
      color: FROST,
      alpha: 0.65,
      life: 8,
      spin: 0,
      hold: 0.3,
    });
    const floor = groundAt(stage, at[0], at[2], at[1]);
    if (at[1] - floor < WAKE.high)
      kit.skirt([at[0], floor, at[2]], 12 * k, {
        stage,
        from: 2.4,
        tall: 2.2 * k,
        alpha: 0.62,
        life: 20 + 8 * k,
      });
    kit.lamps.flash(at, MOON, 700 * k, 6);
    kit.quake(...at, 0.9 * k, s.f.slot);
    if (gun === "gunL") return;
    s.actor.motion.kick("pz", -5 * k);
    s.actor.motion.kick("chestX", -1.3 * k);
  }

  private roar(s: Scene, r: Round): void {
    const { kit } = this;
    const { f, w, actor } = s;
    const { dir } = r.flight;
    const ahead = xyz(r.from.clone().addScaledVector(dir, 6));
    kit.glows.add(GLOW.star, {
      at: ahead,
      size: 34,
      color: FLARE,
      life: 6,
      hold: 0.5,
      front: -BEHIND,
    });
    kit.glows.add(GLOW.disc, {
      at: ahead,
      normal: xyz(dir),
      size: 9,
      grow: 3,
      color: kit.sides.tone(f.team, 1.8, 0.4),
      alpha: 0.8,
      life: 12,
      spin: 0,
      hold: 0.3,
    });
    kit.skirt([f.x, f.y, f.z], 36, { stage: w.stage, from: 6, tall: 4.4, alpha: 0.7, life: 50 });
    this.cracks.add(w.stage, [f.x, f.y, f.z], 26, 1.5, 100);
    kit.lamps.flash(ahead, MOON, 2400, 14);
    kit.quake(f.x, f.y, f.z, 3.8, f.slot);
    actor.motion.kick("pz", -46);
    actor.motion.kick("chestX", -9);
  }

  override struck(s: Scene, e: SimEvent, r: Round | undefined): void {
    if (!r) return;
    const crew = this.shafts.filter((q) => pairOf(q.round) === pairOf(r));
    for (const q of crew) q.hit = this.beat;
    const at: V = [e.x, e.y, e.z];
    if (r.last) return this.doom(s, at);
    if (this.beat - this.crossed < 3) return;
    this.crossed = this.beat;
    const { kit } = this;
    const k = 1 + 0.1 * pairOf(r);
    kit.glows.add(GLOW.star, { at, size: 13 * k, color: FLARE, life: 5, hold: 0.5 });
    for (const { round } of crew) {
      const { dir } = round.flight;
      kit.glows.add(GLOW.disc, {
        at,
        normal: xyz(dir),
        size: 4 * k,
        grow: 1.2 * k,
        color: kit.sides.tone(s.f.team, 1.9, 0.4),
        alpha: 0.8,
        life: 9,
        spin: 0,
        hold: 0.35,
      });
      kit.sparks(at, 9, 4.2, { way: xyz(dir), spread: 0.32, size: 0.2, life: 18 });
    }
    kit.quake(...at, 1.1 * k, s.f.slot);
  }

  override grounded(s: Scene, e: SimEvent, r: Round): boolean {
    if (e.t !== "wall") return false;
    const at: V = [e.x, e.y, e.z];
    if (r.last) this.doom(s, at);
    else this.kit.boom(at, 5, { stage: s.w.stage, scar: false, lumps: 3, soot: 0.6 });
    return true;
  }

  override spent(_s: Scene, r: Round): void {
    for (const q of this.shafts) if (q.round === r) q.done = this.beat;
  }

  private doom(s: Scene, at: V): void {
    const { kit } = this;
    const { stage } = s.w;
    const crew = this.shafts.slice(-CREW);
    kit.glows.add(GLOW.star, { at, size: 46, color: FLARE, life: 6, hold: 0.5 });
    for (const { round, gun } of crew)
      kit.glows.add(GLOW.disc, {
        at,
        normal: xyz(round.flight.dir),
        size: gun === "chest" ? 10 : 7,
        grow: gun === "chest" ? 4.4 : 2.8,
        color: kit.sides.tone(s.f.team, 2, 0.4),
        life: 15,
        spin: 0,
        hold: 0.4,
      });
    kit.lamps.flash([at[0], at[1] + 10, at[2]], MOON, 2600, 16);
    kit.quake(...at, 4.4, s.f.slot);
    const y = groundAt(stage, at[0], at[2], at[1] + 4);
    if (at[1] - y > WAKE.high) return;
    const ground: V = [at[0], y, at[2]];
    this.cracks.add(stage, ground, 24, 2, 110);
    kit.skirt(ground, 34, { stage, tall: 6, alpha: 0.8, life: 50 });
    for (const { round, gun } of crew) this.split(stage, ground, round.flight.dir, gun === "chest");
  }

  private split(stage: Stage, [x, y, z]: V, { x: dx, z: dz }: Vector3, middle: boolean): void {
    const { kit } = this;
    const flat = Math.hypot(dx, dz) || 1;
    const [c, e] = [dx / flat, dz / flat];
    const big = middle ? 1 : 0.72;
    const on = (far: number): V => {
      const [px, pz] = [x + c * far, z + e * far];
      return [px, groundAt(stage, px, pz, y + 5), pz];
    };
    for (let i = 0; i < SPRAY.n; i++) {
      const at = on(SPRAY.first + i * SPRAY.step);
      const k = (1 - 0.1 * i) * big;
      kit.after(1 + Math.round(i * SPRAY.pace), () =>
        this.dust.add(stage, {
          at,
          r: 3.2 * k,
          tall: 24 * k * kit.r(1.12, 0.85),
          life: kit.r(52, 40),
          lean: [c * 0.35 + kit.r(0.12), e * 0.35 + kit.r(0.12)],
          dirt: kit.dust,
          thick: 1.7,
        }),
      );
    }
    this.ruts.push({
      pts: Array.from({ length: RUT.knots }, (_, i) => {
        const run = (i / (RUT.knots - 1)) * RUT.long * big;
        const at = on(run);
        return { x: at[0], y: at[1] + 0.3, z: at[2], run };
      }),
      wide: 3.4 * big,
      age: 0,
    });
  }

  override tick(s: Scene): void {
    this.beat++;
    this.cracks.tick();
    this.dust.tick();
    const now = this.since(s);
    if (now >= 0) this.run = now;
    else if (this.run >= 0) this.run = Math.max(this.run, CORD.stow) + 1;
    if (now < 0 && this.run > CORD.stow + CORD.back) this.run = -1;
    this.shafts = this.shafts.filter((q) => !q.done || this.beat - q.done < fadeOf(q));
    this.flashes = this.flashes.filter((q) => this.beat - q.born < q.life);
    this.ruts = this.ruts.filter((q) => ++q.age < RUT.life);
    for (const gun of BOTH) this.trace(s, gun);
    if (now === LAUNCH && s.f.mode === 0) this.launch(s);
    if (now < 0) return;
    const last = s.f.action?.spawns?.at(-1)?.at ?? 0;
    if (now >= CHARGE.from && now < last) this.gather(s, now, last);
    if (now >= VENT.from && now < VENT.to && now % 2 === 0) this.vent(s, now);
  }

  private trace({ actor, w }: Scene, gun: Hull): void {
    const list = this.prints[gun];
    for (const q of list) q.age++;
    while (list[0] && list[0].age > WAKE.life) list.shift();
    if (this.run < LAUNCH) return;
    const { x, y, z } = actor.point(`@float${HULLS[gun].side}`);
    const floor = groundAt(w.stage, x, z, y);
    const last = list.at(-1);
    if (y - floor > WAKE.high || (last && Math.hypot(x - last.x, z - last.z) < WAKE.step)) return;
    list.push({ x, y: floor + 0.4, z, age: 0 });
  }

  private launch({ actor, f, w }: Scene): void {
    const { kit } = this;
    for (const gun of BOTH) {
      const { side, x } = HULLS[gun];
      const at = actor.point(`@elbow${side}`, [x, -1.1, 0]);
      const out = actor
        .point(`@float${side}`)
        .sub(new Vector3(f.x, at.y, f.z))
        .setY(0)
        .normalize();
      kit.glows.add(GLOW.star, { at: xyz(at), size: 7, color: FLARE, life: 5, hold: 0.5 });
      kit.glows.add(GLOW.disc, {
        at: xyz(at),
        normal: xyz(out),
        size: 3,
        grow: 1.5,
        color: FROST,
        alpha: 0.7,
        life: 9,
        spin: 0,
        hold: 0.3,
      });
      kit.sparks(xyz(at), 16, 2.6, { way: xyz(out), spread: 0.7, size: 0.16, life: 20 });
      kit.lamps.flash(xyz(at), MOON, 700, 7);
    }
    kit.skirt([f.x, f.y, f.z], 22, { stage: w.stage, from: 5, tall: 3, alpha: 0.7, life: 34 });
    kit.quake(f.x, f.y, f.z, 1.6, f.slot);
  }

  private gather(s: Scene, now: number, last: number): void {
    const { kit } = this;
    const k = (now - CHARGE.from) / (last - CHARGE.from);
    for (const gun of ALL) {
      const big = gun === "chest" ? 1.3 : 1;
      const at = s.actor.point(gun);
      kit.glows.add(GLOW.orb, {
        at: xyz(at),
        size: (1 + 2.8 * k) * big,
        color: kit.sides.tone(s.f.team, 0.6 + 1.8 * k, 0.5),
        life: 3,
        alpha: 0.7,
      });
      for (let i = 0; i < 2; i++) {
        const d = kit.around();
        const far = kit.r(14, 8) * big;
        kit.glows.add(GLOW.streak, {
          at: [at.x + d[0] * far, at.y + d[1] * far, at.z + d[2] * far],
          vel: [-d[0] * far * 0.14, -d[1] * far * 0.14, -d[2] * far * 0.14],
          size: 0.2,
          color: kit.sides.tone(s.f.team, 2.6, 0.5),
          life: 7,
          drag: 1,
          stretch: 3,
        });
      }
    }
  }

  private vent(s: Scene, now: number): void {
    const { kit } = this;
    const at = s.actor.point(ALL[(now >> 1) % ALL.length]!);
    kit.clouds.add({
      at: xyz(at),
      vel: [kit.r(0.06), kit.r(0.26, 0.14), kit.r(0.06)],
      size: 1.5,
      grow: 0.1,
      life: kit.r(50, 32),
      tint: STEAM,
      alpha: 0.42,
      drag: 0.97,
      from: 6,
      rush: 1.2,
      tilt: 3,
    });
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.cracks.draw(alpha);
    this.dust.draw(alpha, eye);
    for (const q of this.ruts) this.rut(q, alpha);
    for (const gun of BOTH) this.wake(this.prints[gun], alpha);
    for (const q of this.shafts) this.shaft(s, q, alpha);
    for (const q of this.flashes) this.brake(s, q, alpha);
    const t = this.run + alpha - 1;
    if (this.run < 0) return;
    for (const gun of BOTH) this.cord(s, gun, t, alpha);
    this.converge(s, t);
  }

  private rut({ pts, wide, age }: Rut, alpha: number): void {
    const t = age + alpha - 1;
    const left = clamp((RUT.life - t) / 40, 0, 1);
    const open = t * 7;
    this.kit.strokes.line(
      LINE.furrow,
      wide,
      pts,
      SALT,
      () => wide,
      (_, k) => (k.run < open && !this.kit.wet([k.x, k.y, k.z]) ? left : 0),
      () => clamp(1 - t / 40, 0, 1),
    );
  }

  private wake(list: readonly Print[], alpha: number): void {
    if (list.length < 3) return;
    const { kit } = this;
    const middle = list[list.length >> 1]!;
    const tone = kit.wet(xyz(middle)) ? FOAM : gain(kit.dust, 1.2);
    const side = (i: number): [number, number] => {
      const [a, b] = [list[Math.max(0, i - 1)]!, list[Math.min(list.length - 1, i + 1)]!];
      const [x, z] = [b.x - a.x, b.z - a.z];
      const long = Math.hypot(x, z) || 1;
      return [-z / long, x / long];
    };
    const t = (u: number): number => list[Math.round(u * (list.length - 1))]!.age + alpha - 1;
    for (const m of [1, -1])
      kit.trails.add(
        list.map((q, i) => {
          const [x, z] = side(i);
          const off = m * (0.7 + 0.13 * (q.age + alpha));
          return { x: q.x + x * off, y: q.y, z: q.z + z * off };
        }),
        (u) => 0.4 + 0.02 * t(u),
        tone,
        (u) => 0.7 * clamp(1 - t(u) / WAKE.life, 0, 1) * Math.min(1, t(u) / 3),
      );
  }

  private shaft(s: Scene, q: Shaft, alpha: number): void {
    const { kit } = this;
    const { flight } = q.round;
    const { dir, age } = flight;
    const from = s.actor.point(q.gun);
    const head = new Vector3().lerpVectors(flight.prev, flight.now, alpha).add(flight.off);
    const t = q.done ? this.beat - q.done + alpha : 0;
    const pierced = q.done && q.done - q.hit <= 2;
    if (pierced)
      head.addScaledVector(dir, PIERCE[q.grand ? "grand" : "shot"] * ease(t / PIERCE.reach));
    const left = clamp(1 - t / fadeOf(q), 0, 1);
    const way = head.clone().sub(from);
    const far = way.length();
    if (left <= 0 || far < 2 || way.dot(dir) < 0) return;
    way.divideScalar(far);
    const loose = pierced ? 0 : clamp((age + alpha - LOOSE.from) / LOOSE.ease, 0, 1);
    const long = mix(far, Math.min(far, LOOSE.tail), loose);
    const tail = head.clone().addScaledVector(way, -long);
    const bloom = 1 + 0.45 * Math.exp(-(age + alpha) / 2.5);
    const wide = q.wide * bloom * (0.2 + 0.8 * left);
    kit.columns.put(
      xyz(tail),
      xyz(head),
      wide,
      kit.sides.tone(s.f.team, 1.35, 0.12),
      Math.min(1, left * 1.7),
      WEAVE.straight,
      flight.id * 0.137,
    );
    kit.beams.put(
      xyz(tail),
      xyz(head.clone().addScaledVector(way, wide * 0.5)),
      wide * CORE,
      kit.sides.tone(s.f.team, 1.6, 0.2),
      SHAFT.blade,
      Math.min(1, left * 1.7),
      flight.id * 0.137,
    );
    kit.strokes.line(
      LINE.twin,
      0.2,
      Array.from({ length: 15 }, (_, i): Knot => {
        const run = long * (i / 14) ** 1.4;
        return knot(tail.clone().addScaledVector(way, run), run - (age + t) * 6);
      }),
      kit.sides.tone(s.f.team, 1.3),
      () => wide * 1.5,
      (u) => left * (1 - u ** 6),
      () => 0.7,
    );
  }

  private brake(s: Scene, { gun, born, life, k }: Flash, alpha: number): void {
    const { kit } = this;
    const t = (this.beat - born + alpha - 1) / life;
    const at = s.actor.point(gun);
    const dir = at
      .clone()
      .sub(s.actor.point(gun, [0, 4, 0]))
      .normalize();
    const [side, up] = this.frame(dir);
    for (const [way, long] of [
      [side, 5],
      [side.clone().negate(), 5],
      [up, 4],
    ] as const)
      kit.beams.put(
        xyz(at),
        xyz(
          at
            .clone()
            .addScaledVector(way, long * k * (0.5 + 0.8 * t))
            .addScaledVector(dir, -2.5 * k),
        ),
        0.8 * k * (1 - 0.7 * t),
        FIRE,
        SHAFT.fire,
        1 - t * t,
        born * 0.37 + long,
      );
  }

  private cord(s: Scene, gun: Hull, t: number, alpha: number): void {
    const { kit } = this;
    const { actor, f } = s;
    const { side, x } = HULLS[gun];
    const root = actor.point(`@elbow${side}`, [x, -1.1, 0]);
    const way = actor.point(`@float${side}`).sub(root);
    const span = way.length();
    const out = ease((t - CORD.from) / CORD.out) * (1 - ease((t - CORD.stow - 1) / CORD.back));
    if (span < CORD.least || out <= 0.02) return;
    const taut = ease((t - CHARGE.from) / 6) * (1 - ease((t - VENT.from) / 14));
    const shook = this.beat - this.whips[gun] + alpha;
    const whip = 1.7 * Math.exp(-shook / 5);
    const across = new Vector3().crossVectors(UP, way).normalize();
    const sag = (CORD.sag * mix(1, 0.12, taut) * span) / 24;
    const on = (u: number): Vector3 => {
      const free = 4 * u * (1 - u);
      const wave = Math.sin(u * 13 - shook * 1.5) * whip * free;
      const p = root
        .clone()
        .addScaledVector(way, u)
        .addScaledVector(across, wave * 0.6);
      p.y += wave - sag * free;
      return p;
    };
    const strip = (a: number, b: number, n: number): Knot[] =>
      Array.from({ length: n }, (_, i) => {
        const u = mix(a, b, i / (n - 1));
        return knot(on(u), u * span);
      });
    kit.strokes.line(
      LINE.rope,
      0.2,
      strip(0, out, CORD.knots),
      kit.sides.tone(f.team, 1.3),
      () => CORD.thick,
      () => 1,
    );
    const live = (a: number, b: number, k: number, wide: number): void =>
      kit.strokes.line(
        LINE.ray,
        0.3,
        strip(a, b, 9),
        kit.sides.tone(f.team, 1.7, 0.3),
        (u) => wide * Math.sin(Math.min(1, u * 1.2) * Math.PI * 0.5),
        (u) => k * u,
        () => 0.8,
      );
    for (const at of new Set(f.action?.spawns?.map((q) => q.at))) {
      const u = 1 - (at - t) / PULSE.lead;
      if (u > 0.05 && u < 1) live(Math.max(0, u - PULSE.long), u, 1, 0.9);
    }
    if (taut > 0.02 && t < VENT.from) live(0, 1, 0.8 * taut, 0.75);
  }

  private converge(s: Scene, t: number): void {
    const last = s.f.action?.spawns?.at(-1)?.at ?? 0;
    const k = (t - CHARGE.from) / (last - CHARGE.from);
    if (k <= 0 || k >= 1 || !s.foe) return;
    const { kit } = this;
    const heart = new Vector3(s.foe.x, s.foe.y + 9.5, s.foe.z);
    for (const gun of ALL) {
      const at = s.actor.point(gun);
      const [side, up] = this.frame(heart.clone().sub(at).normalize());
      const big = gun === "chest" ? 1.4 : 1;
      for (let i = 0; i < CHARGE.rings; i++) {
        const u = (t / CHARGE.beat + i / CHARGE.rings) % 1;
        kit.loop(
          xyz(at),
          xyz(side),
          xyz(up),
          mix(9, 0.9, u ** 0.8) * big,
          0.12 + 0.2 * u,
          kit.sides.tone(s.f.team, 1.8, 0.35),
          k * u * 0.9,
        );
      }
    }
  }

  override clear(): void {
    this.shafts = [];
    this.flashes = [];
    this.ruts = [];
    this.prints = { gunL: [], gunR: [] };
    this.cracks.clear();
    this.dust.clear();
    this.run = -1;
    this.crossed = -99;
  }
}
