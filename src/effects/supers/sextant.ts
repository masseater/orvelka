import { Matrix4, Vector3, type BufferGeometry } from "three/webgpu";
import { DEG, clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { WEAVE } from "#/effects/columns.ts";
import { GLOW } from "#/effects/glows.ts";
import type { V } from "#/render/index.ts";
import type { SimEvent } from "#/sim/index.ts";
import { CARDS, SYSTEM, type ActionDef, type ShotSpec } from "#/tuning/index.ts";
import { gain, xyz } from "#/vec.ts";
import { Props, poised } from "./props.ts";
import { Scraps } from "./scraps.ts";
import { POLISHED, box, carve, joined, limb, solid } from "./shapes.ts";
import { Showpiece, type Backstage, type Round, type Scene } from "./showpiece.ts";

const LEAVES = 8;
const REACH = (CARDS.get("sextant.super")!.def as ActionDef).spawns![0]!.shot.seek!;
const LEAF = { lean: 12 * DEG, wide: 8 * DEG, root: 3, size: 2.5, grown: 12, kick: 3 };
const RIM = { inner: 0.9, end: 80 * DEG, fine: 2.1 * DEG, coarse: 5, gone: 16 };
const LINKS = { side: 19, step: 4.2 * DEG, from: 5, gap: 0.36, slide: 6, far: 9, coarse: 5 };
const OWN = {
  from: 3,
  grown: 12,
  small: 3.4,
  wide: 12.5,
  root: 5,
  apart: 21 * DEG,
  swing: 15,
  sent: 24,
  gone: 9,
};
const RAY = { wide: 1.3, fade: 11 };
const GRAND = { wide: 2.7, fade: 16, flash: 44 };
const WAKE = 9;
const CHEST = 9.5;
const SIGHT = { each: 9, all: 24 };
const BRASS: V = [1.75, 1.12, 0.26];
const GOLD: V = [0.66, 0.33, 0.05];
const INK: V = [0.02, 0.03, 0.04];
const IVORY: V = [0.8, 0.78, 0.73];

interface Leaf {
  round: Round;
  spec: ShotSpec;
  dial: number;
  shots: number;
  kick: number;
  path: Vector3[];
}

interface Ray {
  round: Round;
  from: Vector3;
  grand: boolean;
  done: number;
}

interface Dial {
  at: Vector3;
  side: Vector3;
  up: Vector3;
}

const between = (g: BufferGeometry, lean: number, wide: number, root: number): BufferGeometry =>
  carve(
    g,
    (x, y) => Math.hypot(x, y) > root * 0.8 && Math.abs(Math.atan2(x, y) - lean) < wide,
  ).applyMatrix4(
    new Matrix4().makeTranslation(0, -root, 0).multiply(new Matrix4().makeRotationZ(lean)),
  );

const link = (long: boolean): BufferGeometry => {
  const { tan } = Math;
  const half = REACH * tan(LINKS.step / 2) * 0.97;
  const [mark, wide]: [V, number] = long ? [IVORY, 0.2] : [INK, 0.11];
  return joined([
    solid(box([-half, -1.7, -0.4], [half, 0, 0.4]), () => GOLD, POLISHED),
    solid(box([-wide, long ? -2.6 : -1.75, -0.5], [wide, long ? 1.1 : -0.7, 0.5]), () => mark),
  ]);
};

export class Sextant extends Showpiece {
  private readonly props: Props<"leaf" | "needle" | "link" | "mark">;
  private readonly scraps = new Scraps<"link" | "mark">();
  private beat = 0;
  private leaves: Leaf[] = [];
  private rays: Ray[] = [];
  private opened = -999;
  private closed = -999;
  private burst = -999;
  private yaw = 0;
  private hand = 0;
  private handWas = 0;
  private readonly hub = new Vector3();
  private readonly was = new Vector3();
  private readonly drift = new Vector3();
  private readonly v = new Vector3();

  constructor(backstage: Backstage, tag: string) {
    super(backstage, tag);
    const { model } = backstage;
    const fan = limb(model, "fan", {});
    this.props = new Props(backstage, {
      leaf: [between(fan, LEAF.lean, LEAF.wide, LEAF.root), LEAVES * 2],
      needle: [between(limb(model, "index", {}), 0, 0.5, LEAF.root), 2],
      link: [link(false), LINKS.side * 2 + 1],
      mark: [link(true), LINKS.side + 1],
    });
  }

  override open(): void {
    this.leaves = [];
    this.rays = [];
    this.opened = -999;
  }

  override fired(s: Scene, round: Round): void {
    const { kit } = this;
    const { team, slot } = s.f;
    if (round.n >= 0) {
      const spec = s.w.shots.find((q) => q.id === round.flight.id)!.spec;
      if (!this.leaves.length) this.begin(s);
      this.leaves.push({ round, spec, dial: spec.dial ?? 0, shots: 0, kick: 99, path: [] });
      kit.glows.add(GLOW.star, {
        at: xyz(round.from),
        size: 5,
        color: gain(BRASS, 2.4),
        life: 6,
        hold: 0.4,
      });
      return;
    }
    const leaf = this.nearest(round.from);
    const grand = !!leaf && ++leaf.shots >= (leaf.spec.shots ?? 1);
    const dir = round.flight.dir;
    const from = round.from.clone().addScaledVector(dir, LEAF.size * 3);
    if (leaf) leaf.kick = 0;
    this.rays.push({ round, from, grand, done: 0 });
    kit.glows.add(GLOW.star, {
      at: xyz(from),
      size: grand ? 20 : 5.5,
      color: kit.sides.tone(team, 3, 0.6),
      life: grand ? 8 : 5,
      hold: 0.4,
    });
    kit.glows.add(GLOW.disc, {
      at: xyz(from),
      normal: xyz(dir),
      size: grand ? 7 : 2.4,
      grow: grand ? 2.2 : 0.8,
      color: kit.sides.tone(team, 1.8, 0.35),
      life: grand ? 12 : 8,
      spin: 0,
      hold: 0.5,
    });
    if (grand) kit.quake(...xyz(from), 0.6, slot);
  }

  private nearest(at: Vector3): Leaf | undefined {
    const far = (q: Leaf): number => q.round.flight.now.distanceTo(at);
    return this.leaves.toSorted((a, b) => far(a) - far(b))[0];
  }

  override struck(s: Scene, e: SimEvent, r: Round | undefined): void {
    const { kit } = this;
    const { team, slot } = s.f;
    const at: V = [e.x, e.y, e.z];
    const ray = this.rays.find((q) => q.round === r);
    if (!ray?.grand) {
      kit.glows.add(GLOW.disc, {
        at,
        normal: r ? xyz(r.flight.dir) : [0, 1, 0],
        size: 3,
        grow: 1.4,
        color: kit.sides.tone(team, 2, 0.45),
        life: 8,
        spin: 0,
        hold: 0.5,
      });
      return;
    }
    if (this.beat - this.burst < 30) return;
    this.burst = this.beat;
    kit.glows.add(GLOW.star, {
      at,
      size: GRAND.flash,
      color: [5.2, 4.9, 4.4],
      life: 7,
      hold: 0.5,
    });
    kit.glows.add(GLOW.orb, {
      at,
      size: 34,
      color: kit.sides.tone(team, 2, 0.3),
      alpha: 0.8,
      life: 14,
      hold: 0.35,
    });
    for (const [size, grow] of [
      [8, 4.2],
      [5, 2.4],
    ] as const)
      kit.glows.add(GLOW.ring, {
        at,
        size,
        grow,
        color: size > 6 ? gain(BRASS, 1.6) : kit.sides.tone(team, 2, 0.4),
        life: 15,
        spin: 0,
        hold: 0.5,
      });
    kit.sparks(at, 60, 4.4, {
      color: gain(BRASS, 3),
      size: 0.26,
      life: 34,
      stretch: 3.2,
    });
    kit.lamps.flash([at[0], at[1] + 8, at[2]], kit.sides.rgb(team), 5200, 16);
    kit.quake(...at, 2.8, slot);
  }

  override spent(_s: Scene, r: Round): void {
    this.leaves = this.leaves.filter((q) => q.round !== r);
    const ray = this.rays.find((q) => q.round === r);
    if (ray) ray.done = 1;
    if (r.n >= 0 && !this.leaves.length) this.shatter();
  }

  private shatter(): void {
    const { kit } = this;
    this.closed = this.beat;
    const dial = { at: this.hub, ...this.frame() };
    const deep = new Vector3().crossVectors(dial.side, dial.up);
    for (let i = -LINKS.side; i <= LINKS.side; i++) {
      const at = this.on(dial, REACH, i * LINKS.step);
      const way = at.clone().sub(this.hub).normalize();
      this.scraps.add({
        name: i % LINKS.coarse ? "link" : "mark",
        at,
        v: way
          .clone()
          .multiplyScalar(kit.r(1.1, 0.45))
          .add(this.v.set(kit.r(0.2), kit.r(0.5, 0.1), kit.r(0.2))),
        q: poised(way, deep),
        axis: new Vector3(...kit.around()),
        spin: kit.r(0.3, 0.1),
        size: [1, 1, 1],
        life: kit.r(70, 46),
      });
    }
  }

  private begin(s: Scene): void {
    this.opened = this.beat;
    this.yaw = this.bearing(s);
    this.goal(s, this.hub);
    this.was.copy(this.hub);
    this.drift.set(0, 0, 0);
    this.hand = this.handWas = -RIM.end;
  }

  private bearing({ f, foe }: Scene): number {
    return foe ? Math.atan2(foe.x - f.x, foe.z - f.z) : f.yaw;
  }

  private goal({ f, foe }: Scene, out: Vector3): Vector3 {
    const { ahead, height } = SYSTEM.shot.drone.dial;
    const to = foe ?? f;
    return out.set(
      to.x - Math.sin(this.yaw) * ahead,
      to.y + height,
      to.z - Math.cos(this.yaw) * ahead,
    );
  }

  private wait({ spec, shots, round }: Leaf): number {
    if (shots >= (spec.shots ?? 1)) return Infinity;
    return Math.max(0, (spec.delay ?? 0) + shots * (spec.every ?? 1) - round.flight.age);
  }

  override tick(s: Scene): void {
    this.beat++;
    for (const r of this.rays) if (r.done) r.done++;
    this.rays = this.rays.filter((r) => r.done < (r.grand ? GRAND.fade : RAY.fade));
    for (const q of this.leaves) {
      const { now, off, age } = q.round.flight;
      q.kick++;
      if (age < WAKE * 2) q.path.push(now.clone().add(off));
      if (q.path.length > WAKE || age >= WAKE * 2) q.path.shift();
    }
    this.scraps.tick(s.w.stage);
    if (!this.leaves.length) return;
    const { rate, grip } = SYSTEM.shot.drone.dial;
    const turn = this.bearing(s) - this.yaw;
    this.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * rate;
    this.was.copy(this.hub);
    this.goal(s, this.v).sub(this.hub).multiplyScalar(rate);
    this.drift.lerp(this.v, grip);
    this.hub.add(this.drift);
    this.handWas = this.hand;
    const soon = Math.min(...this.leaves.map((q) => this.wait(q)));
    if (soon === Infinity) return;
    const next = this.leaves.filter((q) => this.wait(q) <= soon);
    const to = next.reduce((sum, q) => sum + q.dial, 0) / next.length;
    this.hand += (to - this.hand) * Math.max(0.22, 1 / Math.max(1, soon));
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.props.begin();
    this.own(s, alpha);
    this.sky(s, alpha);
    for (const q of this.leaves) this.leaf(s, q, alpha);
    for (const r of this.rays) this.ray(s, r, alpha);
    this.scraps.draw(this.props, alpha, eye);
    this.props.end();
  }

  private own(s: Scene, alpha: number): void {
    const { kit } = this;
    const now = this.since(s);
    const t = now + alpha - 1 - OWN.from;
    if (now < 0 || t < 0) return;
    const gone = ease((t + OWN.from - OWN.sent) / OWN.gone);
    if (gone >= 1) return;
    const k = ease(t / OWN.grown);
    const at = s.actor.point("@fan", [0, 0, -0.8]);
    const dial = {
      at,
      side: s.actor.point("@fan", [-1, 0, -0.8]).sub(at),
      up: s.actor.point("@fan", [0, 1, -0.8]).sub(at),
    };
    const r = mix(OWN.small, OWN.wide, k) * (1 + gone * 0.8);
    const shown = (1 - gone) * clamp(t / 4, 0, 1);
    this.scale(dial, r, RIM.end * k, shown);
    for (let n = 0; n < LEAVES; n++) {
      const a = (n - (LEAVES - 1) / 2) * OWN.apart;
      if (Math.abs(a) > RIM.end * k) continue;
      kit.trails.add(
        [OWN.root, r * RIM.inner].map((far) => this.on(dial, far, a)),
        (u) => 0.5 - 0.3 * u,
        gain(BRASS, 1.5),
        (u) => shown * (1 - u * 0.55),
      );
    }
    const a = mix(-RIM.end, RIM.end, ease((t - 4) / OWN.swing));
    kit.trails.add(
      [0, 0.5, 1.12].map((u) => this.on(dial, r * u, a)),
      (u) => 0.6 - 0.4 * u,
      kit.sides.tone(s.f.team, 2, 0.35),
      () => shown,
    );
  }

  private frame(): { side: Vector3; up: Vector3 } {
    return {
      side: new Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw)),
      up: new Vector3(0, 1, 0),
    };
  }

  private sky(s: Scene, alpha: number): void {
    const t = this.beat - this.opened + alpha - 1;
    const over = this.leaves.length ? 0 : (this.beat - this.closed + alpha - 1) / RIM.gone;
    if (this.opened < 0 || over >= 1) return;
    const at = new Vector3().lerpVectors(this.was, this.hub, alpha);
    const dial = { at, ...this.frame() };
    if (over) return this.scale(dial, REACH * (1 + 0.6 * ease(over)), RIM.end, 1 - over);
    const { kit } = this;
    const deep = new Vector3().crossVectors(dial.side, dial.up);
    for (let i = -LINKS.side; i <= LINKS.side; i++) {
      const k = ease((t - LINKS.from - (i + LINKS.side) * LINKS.gap) / LINKS.slide);
      if (k <= 0) continue;
      const spot = this.on(dial, REACH + LINKS.far * (1 - k), i * LINKS.step);
      const way = this.v.copy(spot).sub(at).normalize();
      this.props.put(i % LINKS.coarse ? "link" : "mark", spot, poised(way, deep), 0.3 + 0.7 * k);
    }
    const r = REACH;
    const k = clamp((t - LINKS.from) / LINKS.slide, 0, 1);
    if (!k) return;
    const a = mix(this.handWas, this.hand, alpha);
    const tip = this.on(dial, r, a);
    const way = tip.clone().sub(at).normalize();
    this.props.put("needle", tip, poised(way, deep), LEAF.size * k);
    kit.trails.add(
      [0.42, 0.7, 1].map((u) => this.v.lerpVectors(at, tip, u).clone()),
      (u) => 0.3 + 0.5 * u,
      kit.sides.tone(s.f.team, 1.9, 0.3),
      (u) => u * k,
    );
  }

  private on({ at, side, up }: Dial, r: number, a: number): Vector3 {
    return at
      .clone()
      .addScaledVector(side, Math.sin(a) * r)
      .addScaledVector(up, Math.cos(a) * r);
  }

  private scale(dial: Dial, r: number, end: number, shown: number): void {
    const { trails } = this.kit;
    const wide = r / REACH;
    const arc = (far: number, w: number, k: number): void =>
      trails.add(
        Array.from({ length: 41 }, (_, i) => this.on(dial, far, mix(-end, end, i / 40))),
        () => w * wide,
        gain(BRASS, k),
        () => shown,
      );
    arc(r, 0.62, 1.5);
    arc(r * RIM.inner, 0.3, 1.2);
    const n = Math.floor(end / RIM.fine);
    for (let i = -n; i <= n; i++) {
      const long = i % RIM.coarse === 0;
      const a = i * RIM.fine;
      trails.add(
        [this.on(dial, r * RIM.inner, a), this.on(dial, r * (long ? 1.05 : 0.95), a)],
        () => (long ? 0.42 : 0.24) * wide,
        gain(BRASS, long ? 1.7 : 1.1),
        () => shown,
      );
    }
  }

  private leaf(s: Scene, q: Leaf, alpha: number): void {
    const { kit } = this;
    const { flight } = q.round;
    const at = new Vector3().lerpVectors(flight.prev, flight.now, alpha).add(flight.off);
    const foe = s.mark?.at ?? this.hub;
    const heart = new Vector3(foe.x, foe.y + CHEST, foe.z);
    const way = heart.clone().sub(at).normalize();
    const t = flight.age + alpha - 1;
    const k = ease(t / LEAF.grown);
    at.addScaledVector(way, -LEAF.kick * Math.exp(-(q.kick + alpha - 1) / 3.5));
    const { side, up } = this.frame();
    this.props.put("leaf", at, poised(way, side.cross(up)), mix(1, LEAF.size, k));
    if (q.path.length > 1)
      kit.trails.add(
        [...q.path, at.clone()],
        (u) => 0.9 * u,
        gain(BRASS, 1.5),
        (u) => u ** 1.5 * clamp(2 - t / WAKE, 0, 1),
      );
    const soon = this.wait(q) - alpha;
    const last = q.shots === (q.spec.shots ?? 1) - 1;
    const early = last ? SIGHT.all : SIGHT.each;
    if (soon > early) return;
    const near = 1 - Math.max(0, soon) / early;
    kit.trails.add(
      [at.clone().addScaledVector(way, LEAF.size * 4), heart],
      () => 0.14 + 0.2 * near,
      kit.sides.tone(s.f.team, 1.8, 0.3),
      (u) => near * (1 - u * 0.4),
    );
  }

  private ray(s: Scene, { round, from, grand, done }: Ray, alpha: number): void {
    const { kit } = this;
    const { flight } = round;
    const { team } = s.f;
    const head = new Vector3().lerpVectors(flight.prev, flight.now, alpha).add(flight.off);
    if (head.distanceTo(from) < 1 || head.clone().sub(from).dot(flight.dir) < 0) return;
    const left = done ? 1 - (done + alpha - 1) / (grand ? GRAND.fade : RAY.fade) : 1;
    kit.columns.put(
      xyz(from),
      xyz(head),
      grand ? GRAND.wide * (0.15 + 0.85 * left) : RAY.wide * left ** 1.4,
      kit.sides.tone(team, 1.35, grand ? 0.1 : 0.2),
      left,
      WEAVE.straight,
      flight.id * 0.137,
    );
  }

  override clear(): void {
    this.leaves = [];
    this.rays = [];
    this.opened = this.closed = this.burst = -999;
    this.scraps.clear();
  }
}
