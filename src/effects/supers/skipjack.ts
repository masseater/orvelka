import { Quaternion, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { GLOW } from "#/effects/glows.ts";
import { BEHIND } from "#/effects/kit.ts";
import { LUMP } from "#/effects/shards.ts";
import { SPUME } from "#/effects/splash.ts";
import { ARC } from "#/effects/trails.ts";
import type { V } from "#/render/index.ts";
import { groundAt, type SimEvent } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { Props } from "./props.ts";
import { Scraps } from "./scraps.ts";
import { rock } from "./shapes.ts";
import { BRINE, Spouts } from "./spouts.ts";
import { Showpiece, type Backstage, type Round, type Scene } from "./showpiece.ts";

const UP = new Vector3(0, 1, 0);
const WAYS = 3;
const FAN = { from: 9, jets: 6, tall: 31, r: 2.3, life: 34 };
const STONE = { size: 1.9, handed: 3, spin: 0.42, float: 0.6 };
const SCOOP = { life: 9, r: 10, tall: 5 };
const BOULDER = { r: 10.6, flat: 0.72, sprung: 57, held: 67, thrown: 4, spin: 0.3 };
const CHUNKS = 30;
const NEARER = 0.94;
const SPLASH = { life: 24, r: 1.5, tall: 13 };
const CROWN = 4.4;
const GEYSER = { life: 36, r: 3, tall: 31, ring: 9, jets: 9 };
const SALT: V = [0.93, 0.9, 0.84];
const SLATE: V = [0.3, 0.36, 0.41];
const WET: V = [0.13, 0.19, 0.24];

interface Scoop {
  at: V;
  yaw: number;
  side: number;
  age: number;
}

const crusted = (x: number, y: number, z: number): V => {
  const grain = 0.86 + 0.28 * Math.abs(Math.sin(x * 9.1 + y * 17.3 + z * 13.7));
  const crest = 0.4 + 0.12 * Math.sin(x * 5 + z * 3);
  const tone = y > crest ? SALT : y < -0.36 + 0.1 * Math.sin(z * 6) ? WET : SLATE;
  return [tone[0] * grain, tone[1] * grain, tone[2] * grain];
};

export class Skipjack extends Showpiece {
  private readonly props: Props<"rock">;
  private readonly scraps = new Scraps<"rock">();
  private readonly hands = new Map<Round, Vector3>();
  private readonly spouts: Spouts;
  private scoops: Scoop[] = [];
  private broken = false;
  private readonly q = new Quaternion();
  private readonly t = new Quaternion();
  private readonly v = new Vector3();

  constructor(backstage: Backstage, tag: string) {
    super(backstage, tag);
    this.spouts = new Spouts(backstage.kit);
    this.props = new Props(backstage.group, {
      rock: [rock(BOULDER.flat, crusted), CHUNKS + 1],
    });
  }

  override open(): void {
    this.hands.clear();
    this.broken = false;
  }

  override fired(s: Scene, r: Round): void {
    const { kit } = this;
    if (r.last) {
      this.hands.set(r, this.lifted(s));
      kit.quake(s.f.x, s.f.y, s.f.z, 1.4, s.f.slot);
      return;
    }
    const wave = Math.floor(r.n / WAYS);
    const hand = this.hand(s, wave % 2 ? "L" : "R");
    this.hands.set(r, hand);
    if (r.n % WAYS) return;
    const { x, y, z } = s.actor.at;
    this.scoops.push({ at: [x, y, z], yaw: s.f.yaw, side: wave % 2 ? 1 : -1, age: 0 });
    kit.glows.add(GLOW.star, {
      at: xyz(hand),
      size: 7,
      color: kit.sides.tone(s.f.team, 3, 0.5),
      life: 5,
      hold: 0.5,
    });
  }

  override grounded(s: Scene, e: SimEvent, r: Round): boolean {
    if (!e.v) return false;
    const floor = groundAt(s.w.stage, e.x, e.z, e.y + 3);
    if (r.last) this.erupt(s, [e.x, floor, e.z], r.flight.dir, 1);
    else if (this.short(s, e)) this.splash(s, [e.x, floor, e.z], r.flight.dir);
    else this.salt([e.x, floor, e.z], 1, 0.7, 0.4);
    return true;
  }

  override struck(s: Scene, e: SimEvent, r: Round | undefined): void {
    if (r?.last) this.shatter(s, new Vector3(e.x, e.y, e.z).add(this.v.set(0, 6, 0)), r);
    else
      this.kit.spume([e.x, e.y + 2, e.z], 3, {
        stage: s.w.stage,
        way: [0, 1, 0],
        speed: 1.1,
        size: 1.6,
        spread: 1.1,
      });
  }

  override spent(s: Scene, r: Round): void {
    this.hands.delete(r);
    if (r.last && !this.broken) this.shatter(s, this.rolling(r, 1), r);
  }

  private short({ f, foe }: Scene, { x, z }: SimEvent): boolean {
    if (!foe) return true;
    const [dx, dz] = [foe.x - f.x, foe.z - f.z];
    return (x - f.x) * dx + (z - f.z) * dz < (dx * dx + dz * dz) * NEARER;
  }

  private splash(s: Scene, at: V, way: Vector3): void {
    const { kit } = this;
    this.spouts.add(s.w.stage, {
      ...SPLASH,
      at,
      tall: SPLASH.tall * kit.r(1.2, 0.8),
      lean: [way.x * 0.16, way.z * 0.16],
      thick: 1.4,
    });
    kit.marks.ring({
      at,
      size: 2,
      grow: 0.75,
      color: [1.9, 1.95, 1.9],
      alpha: 0.7,
      life: 14,
      hold: 0.8,
    });
    this.salt(at, 1, 0.8, 0.5);
  }

  private salt(at: V, n: number, speed: number, size: number): void {
    const { kit } = this;
    for (let i = 0; i < n; i++) {
      const [x, y, z] = kit.around(0.8);
      const k = speed * kit.r(1.2, 0.6);
      kit.shards.add({
        at: [at[0] + x, at[1] + 1, at[2] + z],
        vel: [x * k * 0.7, (Math.abs(y) * 0.5 + 1.1) * k, z * k * 0.7],
        size: size * kit.r(1.3, 0.6),
        color: SALT,
        life: kit.r(70, 46),
        floor: at[1],
        kind: LUMP,
      });
    }
  }

  private erupt(s: Scene, at: V, way: Vector3, k: number): void {
    const { kit } = this;
    const { stage } = s.w;
    const from = Math.atan2(-way.z, -way.x);
    for (let i = 0; i < GEYSER.jets; i++) {
      const a = from + (i / (GEYSER.jets - 1) - 0.5) * CROWN;
      const [c, e] = [Math.cos(a), Math.sin(a)];
      const [x, z] = [at[0] + c * GEYSER.ring * k, at[2] + e * GEYSER.ring * k];
      this.spouts.add(stage, {
        at: [x, groundAt(stage, x, z, at[1] + 4), z],
        r: GEYSER.r * k * kit.r(1.2, 0.85),
        tall: GEYSER.tall * k * (0.62 + 0.38 * Math.sin((i / (GEYSER.jets - 1)) * Math.PI)),
        life: GEYSER.life * kit.r(1.1, 0.85),
        lean: [c * 0.34, e * 0.34],
      });
    }
    kit.skirt(at, 30 * k, { stage, tall: 5 * k, alpha: 0.75, life: 40, tint: SPUME });
    this.salt(at, Math.round(12 * k), 2.1 * k, 0.9);
    kit.quake(...at, 1.8 * k, s.f.slot);
  }

  private shatter(s: Scene, at: Vector3, r: Round): void {
    if (this.broken) return;
    this.broken = true;
    const { kit } = this;
    const { stage } = s.w;
    const p = xyz(at);
    const floor = groundAt(stage, p[0], p[2], p[1] + 2);
    const { dir } = r.flight;
    for (let i = 0; i < CHUNKS; i++) {
      const way = new Vector3(...kit.around(0.9));
      const heavy = i % 5 === 0;
      const big = heavy ? kit.r(4.4, 3.2) : kit.r(2.4, 1.1);
      if (heavy) way.addScaledVector(dir, -2 * Math.max(0, way.dot(dir)));
      this.scraps.add({
        name: "rock",
        at: at.clone().addScaledVector(way, BOULDER.r * kit.r(0.75, 0.3)),
        v: way
          .multiplyScalar(kit.r(2.6, 1.1))
          .addScaledVector(dir, heavy ? 0 : kit.r(0.8, 0.1))
          .add(this.v.set(0, kit.r(2.3, 0.9), 0)),
        q: new Quaternion().setFromAxisAngle(this.v.set(...kit.around()).normalize(), kit.r(3)),
        axis: new Vector3(...kit.around()),
        spin: kit.r(0.32, 0.1),
        size: [big, big * kit.r(1.1, 0.7), big * kit.r(1.1, 0.75)],
        life: kit.r(96, 70),
      });
    }
    kit.glows.add(GLOW.star, {
      at: p,
      size: 34,
      color: [5, 4.6, 4],
      life: 5,
      hold: 0.5,
      front: -BEHIND,
    });
    kit.glows.add(GLOW.ring, {
      at: p,
      size: 8,
      grow: 4.4,
      color: kit.sides.tone(s.f.team, 2.6, 0.5),
      life: 13,
      spin: 0,
      hold: 0.4,
    });
    kit.sparks(p, 40, 3.6, { color: [4.2, 4.2, 4], size: 0.24, life: 26, stretch: 3, floor });
    this.erupt(s, [p[0], floor, p[2]], dir, 1.2);
    this.salt([p[0], floor + 6, p[2]], 16, 2.4, 1);
    kit.lamps.flash([p[0], p[1] + 8, p[2]], [0.85, 0.95, 1], 3000, 12);
    kit.quake(...p, 2.6, s.f.slot);
  }

  override tick(s: Scene): void {
    this.scoops = this.scoops.filter((q) => ++q.age < SCOOP.life);
    this.spouts.tick();
    this.scraps.tick(s.w.stage);
    const now = this.since(s);
    if (now >= FAN.from) this.fan(s, now - FAN.from);
    if (now === BOULDER.sprung) {
      const { x, z } = this.behind(s, 9);
      const { yaw } = s.actor;
      const ahead = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      this.erupt(s, [x, groundAt(s.w.stage, x, z, s.f.y + 4), z], ahead, 0.8);
    }
    if (now > BOULDER.sprung && now < BOULDER.held + 5) this.drip(s);
  }

  private fan(s: Scene, n: number): void {
    const { kit } = this;
    const { stage } = s.w;
    const { at, yaw } = s.actor;
    if (n === 0) {
      kit.skirt(xyz(at), 26, { stage, tall: 4, alpha: 0.75, life: 36, tint: SPUME });
      kit.quake(at.x, at.y, at.z, 1.2, s.f.slot);
      this.salt(xyz(at), 8, 1.5, 0.6);
    }
    if (n >= FAN.jets) return;
    for (const side of [-1, 1]) {
      const a = yaw + Math.PI + side * (0.34 + n * 0.3);
      const [c, e] = [Math.sin(a), Math.cos(a)];
      const [x, z] = [at.x + c * 11, at.z + e * 11];
      this.spouts.add(stage, {
        at: [x, groundAt(stage, x, z, at.y + 4), z],
        r: FAN.r,
        tall: FAN.tall * (1 - n * 0.095),
        life: FAN.life,
        lean: [c * (0.16 + n * 0.1), e * (0.16 + n * 0.1)],
        thick: 0.8,
      });
    }
  }

  private drip(s: Scene): void {
    const { kit } = this;
    const at = this.lifted(s);
    for (let i = 0; i < 4; i++) {
      const [x, , z] = kit.around(0.2);
      kit.glows.add(GLOW.streak, {
        at: [at.x + x * BOULDER.r * 0.9, at.y - 4, at.z + z * BOULDER.r * 0.9],
        vel: [x * 0.1, -0.2, z * 0.1],
        size: 0.22,
        color: [1.7, 1.9, 1.9],
        life: 22,
        fall: 0.09,
        stretch: 3,
        hold: 0.8,
        floor: s.f.y,
      });
    }
  }

  private behind({ actor: { at, yaw } }: Scene, far: number): Vector3 {
    return new Vector3(at.x - Math.sin(yaw) * far, at.y, at.z - Math.cos(yaw) * far);
  }

  private hand({ actor }: Scene, side: "L" | "R"): Vector3 {
    return actor.point(`@wrist${side}`, [0, -1.6, 0]);
  }

  private lifted(s: Scene): Vector3 {
    return this.hand(s, "L")
      .add(this.hand(s, "R"))
      .multiplyScalar(0.5)
      .add(this.v.set(0, BOULDER.r * 0.7, 0));
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.props.begin();
    this.scraps.draw(this.props, alpha, eye);
    this.spouts.draw(alpha, eye);
    for (const q of this.scoops) this.scoop(s, q, alpha, eye);
    for (const r of this.hands.keys()) {
      if (r.last) this.boulder(s, this.rolling(r, alpha), r, alpha);
      else this.stone(s, r, alpha);
    }
    const t = this.since(s) + alpha - 1;
    const thrown = [...this.hands.keys()].some((r) => r.last) || this.broken;
    if (t > BOULDER.sprung && !thrown) this.heave(s, t);
    this.props.end();
  }

  private heave(s: Scene, t: number): void {
    const k = ease((t - BOULDER.sprung) / (BOULDER.held - BOULDER.sprung));
    const at = this.behind(s, 9)
      .setY(s.f.y - BOULDER.r)
      .lerp(this.lifted(s), k);
    this.props.put("rock", at, this.spun(t), BOULDER.r);
  }

  private spun(t: number): Quaternion {
    return this.q
      .setFromAxisAngle(this.v.set(1, 0, 0.4).normalize(), 0.24)
      .multiply(this.t.setFromAxisAngle(UP, t * BOULDER.spin));
  }

  private path(r: Round, alpha: number, up: number, handed: number): Vector3 {
    const { prev, now, off, age } = r.flight;
    const k = clamp((age + alpha - 1) / handed, 0, 1);
    const at = new Vector3().lerpVectors(prev, now, alpha).add(off);
    at.y += up;
    return at.lerp(this.hands.get(r) ?? at, (1 - k) ** 2);
  }

  private rolling(r: Round, alpha: number): Vector3 {
    return this.path(r, alpha, BOULDER.r * BOULDER.flat * 0.86, BOULDER.thrown);
  }

  private stone(s: Scene, r: Round, alpha: number): void {
    const { age, dir, v } = r.flight;
    const t = age + alpha - 1;
    const at = this.path(r, alpha, STONE.float, STONE.handed);
    this.q
      .setFromAxisAngle(this.v.set(dir.z, 0, -dir.x).normalize(), -0.2)
      .multiply(this.t.setFromAxisAngle(UP, t * STONE.spin));
    this.volleys.prop("stone", s.f.team, at, this.q.clone(), STONE.size);
    const long = Math.min(age, 6);
    if (long < 1) return;
    this.kit.trails.add(
      [1, 0.5, 0].map((k) => ({
        x: at.x - v.x * k * long,
        y: at.y - 0.3,
        z: at.z - v.z * k * long,
      })),
      (u) => 0.3 + 1.7 * u,
      this.kit.sides.tone(s.f.team, 1.7, 0.45),
      (u) => 0.75 * u,
    );
  }

  private boulder(s: Scene, at: Vector3, r: Round, alpha: number): void {
    const { kit } = this;
    const { dir, v, age } = r.flight;
    const t = age + alpha - 1;
    this.props.put("rock", at, this.spun(BOULDER.held + t), BOULDER.r);
    const p = xyz(at);
    kit.loop(
      p,
      [dir.z, 0.12, -dir.x],
      [dir.x, 0.1, dir.z],
      BOULDER.r * 1.12,
      0.7,
      kit.sides.tone(s.f.team, 2.6, 0.35),
      0.9,
    );
    const long = Math.min(t, 7);
    if (long <= 0) return;
    for (const side of [-1, -0.5, 0.5, 1]) {
      const out = side * BOULDER.r * 0.96;
      kit.trails.add(
        [1, 0.66, 0.33, 0].map((k) => ({
          x: at.x + dir.z * out - v.x * k * long,
          y: at.y + (1 - Math.abs(side)) * 5,
          z: at.z - dir.x * out - v.z * k * long,
        })),
        (u) => 0.2 + 1.5 * u,
        kit.sides.tone(s.f.team, 1.8, 0.35),
        (u) => 0.7 * u * clamp(t / 4, 0, 1),
      );
    }
  }

  private scoop(s: Scene, { at, yaw, side, age }: Scoop, alpha: number, eye: Vector3): void {
    const t = (age + alpha - 1) / SCOOP.life;
    const reach = SCOOP.r * (0.7 + 0.9 * t);
    const away = Math.atan2(at[0] - eye.x, at[2] - eye.z);
    const turn = (u: number): number => yaw + side * mix(1.5, -1.2, u);
    const point = (i: number, v: number): V => {
      const a = turn(i / 15);
      const out = reach * (1 + 0.24 * v);
      const high = SCOOP.tall * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.8)) * v;
      return [at[0] + Math.sin(a) * out, at[1] - 0.2 + high, at[2] + Math.cos(a) * out];
    };
    const { kit } = this;
    kit.arcs.sheet(
      16,
      5,
      point,
      BRINE,
      ARC.surf,
      side + yaw,
      (u) =>
        0.8 *
        (1 - t * t) *
        Math.sin(u * Math.PI) ** 0.7 *
        (0.1 + 0.9 * Math.abs(Math.cos(turn(u) - away)) ** 1.3),
      (i) => 0.08 + 0.05 * Math.sin((i / 15) * Math.PI),
    );
    const [c, e] = [Math.cos(yaw), Math.sin(yaw)];
    kit.arcs.sheet(
      16,
      4,
      (i, v) => {
        const a = side * mix(1.7, -1.5, i / 15);
        const out = 6 + 4.6 * v + 2 * t;
        const [x, z] = [Math.sin(a) * out, Math.cos(a) * out];
        return [at[0] + c * x + e * z, at[1] + 7 - 3.4 * (i / 15), at[2] - e * x + c * z];
      },
      kit.sides.tone(s.f.team, 1.3, 0.2),
      ARC.slash,
      side * 0.3,
      (u) => (1 - t) * u,
    );
  }

  override clear(): void {
    this.hands.clear();
    this.spouts.clear();
    this.scoops = [];
    this.scraps.clear();
  }
}
