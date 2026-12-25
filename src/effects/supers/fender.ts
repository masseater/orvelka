import { Quaternion, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { munition } from "#/mech/index.ts";
import { mix } from "#/motion/index.ts";
import { GLOW } from "#/effects/glows.ts";
import { BEHIND } from "#/effects/kit.ts";
import type { V } from "#/render/index.ts";
import { groundAt, limp, type SimEvent } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { Props } from "./props.ts";
import { carve, joined, repaint, reshape, solid } from "./shapes.ts";
import { Showpiece, type Backstage, type Round, type Scene } from "./showpiece.ts";

const MANY = 12;
const TAU = Math.PI * 2;
const UP = new Vector3(0, 1, 0);
const WREATH = { r: 10.4, up: 13, back: 4.6, turn: 0.012, size: 1.5, stagger: 1.7 };
const REACH = 5;
const TOSS = { size: 1.75, lean: 0.34, spin: 0.21 };
const GIANT = { size: 5.4, grown: 9 };
const CAGE = { heart: 9.5, wide: 10, step: 0.26, tall: 6.4, land: 9 };
const RIM = 1.54;
const SLIM = 0.27;
const PARTS = 8;
const JOINT = 0.05;
const TIGHT = { ticks: 6, k: 0.8 };
const LET_GO = 5;
const SCRAP = { life: 74, thick: 0.6, fade: 16 };
const RED: V = [0.92, 0.1, 0.03];
const FOAM: V = [0.9, 0.78, 0.5];
const ROPE: V = [0.32, 0.27, 0.22];
const WHITE: V = [0.95, 0.93, 0.88];

interface Pose {
  at: Vector3;
  q: Quaternion;
  size: number;
}

interface Catch {
  n: number;
  from: Pose;
  born: number;
}

interface Piece {
  paint: "white" | "red";
  at: Vector3;
  v: Vector3;
  q: Quaternion;
  axis: Vector3;
  spin: number;
  size: number;
  age: number;
}

const part = (x: number, _y: number, z: number): number =>
  (Math.atan2(z, x) / TAU + 1) * PARTS + 0.5;
const striped = (...mid: V): V => {
  const u = part(...mid);
  const edge = Math.abs(u - Math.round(u));
  return edge < JOINT ? ROPE : Math.floor(u) % 2 ? RED : WHITE;
};
const cuffed = (...mid: V): boolean => striped(...mid) === WHITE;
const first = (...mid: V): boolean => {
  const u = part(...mid) % PARTS;
  return u > JOINT && u < 1 - JOINT;
};
const swell =
  (k: number, by = 1) =>
  (x: number, y: number, z: number): V => {
    const r = Math.hypot(x, z) || 1;
    const to = (RIM + (r - RIM) * k) / r / by;
    return [x * to, (y * k) / by, z * to];
  };

const lid = (side: number): V[] =>
  Array.from({ length: 8 }, (_, i): V => {
    const a = (i / 8) * TAU * side;
    const [r, turn] = [RIM + Math.cos(a) * 0.39, (side * Math.PI) / PARTS];
    return [r * Math.cos(turn), Math.sin(a) * 0.39, r * Math.sin(turn)];
  });

const shapes = () => {
  const buoy = munition("buoy");
  const scrap = (paint: V) =>
    reshape(
      joined([repaint(carve(buoy, first), () => paint), solid([lid(1), lid(-1)], () => FOAM)]),
      (x, y, z) => [x - RIM, y, z],
    );
  return {
    hoop: [reshape(repaint(buoy, striped), swell(SLIM, RIM)), MANY],
    cuffs: [repaint(reshape(carve(buoy, cuffed), swell(1.06)), () => WHITE), MANY * 2],
    white: [scrap(WHITE), (MANY * PARTS) / 2],
    red: [scrap(RED), (MANY * PARTS) / 2],
  } as const;
};

const spring = (t: number): number =>
  t <= 0 ? 0 : 1 - Math.exp(-0.42 * t) * Math.cos(0.62 * t) * (1 + 0.1 * t);

export class Fender extends Showpiece {
  private readonly props: Props<"hoop" | "cuffs" | "white" | "red">;
  private beat = 0;
  private from = -1;
  private rounds: Round[] = [];
  private caught: Catch[] = [];
  private pieces: Piece[] = [];
  private free = 0;
  private squeeze = 0;
  private squeezed = 0;
  private readonly heart = new Vector3();
  private readonly was = new Vector3();
  private readonly v = new Vector3();
  private readonly n = new Vector3();
  private readonly t = new Quaternion();

  constructor(backstage: Backstage, tag: string) {
    super(backstage, tag);
    this.props = new Props(backstage.group, shapes());
  }

  override open(): void {
    this.from = this.beat;
    this.rounds = [];
  }

  override fired(_s: Scene, r: Round): void {
    this.rounds.push(r);
  }

  override spent(_s: Scene, r: Round): void {
    this.rounds = this.rounds.filter((q) => q !== r);
  }

  override struck(s: Scene, e: SimEvent, r: Round | undefined): void {
    if (!r || s.foe?.slot !== e.a) return;
    const from = this.flying(r, 1);
    if (!this.caught.length) this.heart.set(s.foe.x, s.foe.y, s.foe.z);
    this.caught.push({
      n: r.n,
      born: this.beat,
      from: { at: from.at.clone().sub(this.heart), q: from.q.clone(), size: from.size },
    });
    this.catchLight(s, from.at);
    if (r.last) this.burst(s);
  }

  private catchLight(s: Scene, at: Vector3): void {
    const { kit } = this;
    const p = xyz(at);
    kit.glows.add(GLOW.disc, {
      at: p,
      normal: [0, 1, 0],
      size: 4,
      grow: 1.7,
      color: kit.sides.tone(s.f.team, 1.3, 0.4),
      life: 9,
      hold: 0.7,
      spin: 0,
    });
    kit.spume(p, 3, { stage: s.w.stage, way: [0, 0.7, 0], speed: 0.9, size: 1.5, spread: 1.2 });
  }

  override tick(s: Scene): void {
    this.beat++;
    const now = this.since(s);
    if (now < 0) this.from = -1;
    else if (this.from < 0) this.from = this.beat - now;
    this.was.copy(this.heart);
    this.scatter(s);
    if (!this.caught.length) return;
    const { foe } = s;
    if (foe) this.heart.set(foe.x, foe.y, foe.z);
    const last = this.rounds.find((r) => r.last);
    const left = last
      ? last.flight.now.distanceTo(this.v.copy(this.heart).setY(this.heart.y + CAGE.heart)) /
        Math.max(0.1, last.flight.v.length())
      : 99;
    this.squeezed = this.squeeze;
    if (left < TIGHT.ticks) this.squeeze = Math.min(1, this.squeeze + 1 / TIGHT.ticks);
    this.free = foe && (limp(foe) || foe.hitstop) ? 0 : this.free + 1;
    if (this.free > LET_GO || (now < 0 && !this.rounds.length)) this.burst(s);
  }

  private scatter(s: Scene): void {
    for (const p of this.pieces) {
      p.age++;
      p.v.multiplyScalar(0.965).y -= 0.045;
      p.at.add(p.v);
      p.q.premultiply(this.t.setFromAxisAngle(p.axis, p.spin));
      const floor = groundAt(s.w.stage, p.at.x, p.at.z, p.at.y + 4) + 0.8;
      if (p.at.y > floor || p.v.y > 0) continue;
      p.at.y = floor;
      p.v.set(p.v.x * 0.6, -p.v.y * 0.42, p.v.z * 0.6);
      p.spin *= 0.6;
    }
    this.pieces = this.pieces.filter((p) => p.age < SCRAP.life);
  }

  private burst(s: Scene): void {
    const { kit, caught } = this;
    const { stage } = s.w;
    const k = Math.min(1, 0.35 + caught.length / MANY);
    const at: V = [this.heart.x, this.heart.y + CAGE.heart, this.heart.z];
    const floor = groundAt(stage, at[0], at[2], at[1]);
    for (const c of caught) {
      const { at: mid, q, size } = this.caged(c, 1);
      for (let i = 0; i < PARTS; i++) {
        const turn = new Quaternion().setFromAxisAngle(UP, (i / PARTS) * TAU);
        const rim = new Vector3(1, 0, 0).applyQuaternion(turn.premultiply(q));
        this.pieces.push({
          paint: i % 2 ? "red" : "white",
          at: rim.clone().multiplyScalar(size).add(mid),
          v: rim
            .multiplyScalar(kit.r(2.3, 1.2) * k)
            .add(this.v.set(kit.r(0.3), kit.r(1.1, 0.3) * k, kit.r(0.3))),
          q: turn,
          axis: new Vector3(...kit.around()),
          spin: kit.r(0.34, 0.12),
          size: size / RIM,
          age: 0,
        });
      }
    }
    kit.glows.add(GLOW.star, { at, size: 30 * k, color: [4.6, 4.2, 3.6], life: 4, hold: 0.6 });
    kit.glows.add(GLOW.orb, {
      at,
      size: 34 * k,
      color: kit.sides.tone(s.f.team, 1.5, 0.3),
      alpha: 0.7,
      life: 8,
      hold: 0.3,
      front: -BEHIND * 2,
    });
    for (const [size, grow, life] of [
      [9, 4.6, 13],
      [6, 2.6, 18],
    ] as const)
      kit.glows.add(GLOW.ring, {
        at,
        size: size * k,
        grow: grow * k,
        color: [3.6, 3.4, 3],
        alpha: 0.8,
        life,
        spin: 0,
        hold: 0.35,
      });
    for (let i = 0; i < 12; i++) {
      const d = kit.around(0.9);
      kit.spume([at[0] + d[0] * 8, at[1] + d[1] * 8, at[2] + d[2] * 8], 3, {
        stage,
        way: d,
        speed: 1.9 * k,
        size: 2.8,
        spread: 0.3,
        life: 34,
      });
    }
    kit.sparks(at, Math.round(40 * k), 3.8, {
      color: [4.4, 4.1, 3.7],
      size: 0.24,
      life: 26,
      stretch: 3,
      floor,
    });
    if (at[1] - floor < 30)
      kit.skirt([at[0], floor, at[2]], 34 * k, { stage, tall: 6 * k, alpha: 0.8, life: 46 });
    kit.lamps.flash([at[0], at[1] + 6, at[2]], [1, 0.9, 0.78], 3200 * k, 12);
    kit.quake(...at, 2.4 * k, s.f.slot);
    this.caught = [];
    this.free = this.squeeze = this.squeezed = 0;
  }

  private turned(q: Quaternion, axis: Vector3, spin: number): Quaternion {
    return q.setFromUnitVectors(UP, axis).multiply(this.t.setFromAxisAngle(UP, spin));
  }

  private seated(s: Scene, n: number, t: number): Pose {
    const { at, yaw } = s.actor;
    const [sx, cz] = [Math.sin(yaw), Math.cos(yaw)];
    const a = Math.PI / 2 - (n / MANY) * TAU - t * WREATH.turn;
    const [c, e] = [Math.cos(a) * WREATH.r, Math.sin(a) * WREATH.r];
    return {
      at: new Vector3(
        at.x - cz * c - sx * WREATH.back,
        at.y + WREATH.up + e,
        at.z + sx * c - cz * WREATH.back,
      ),
      q: this.turned(new Quaternion(), this.n.set(sx, 0, cz), a),
      size: WREATH.size * spring(t - 2 - n * WREATH.stagger),
    };
  }

  private flying(r: Round, alpha: number): Pose {
    const { prev, now, off, dir, age } = r.flight;
    const t = age + alpha - 1;
    const wave = r.n * 1.7 + t * 0.22;
    const axis = this.n
      .set(dir.z * Math.sin(wave), 1, -dir.x * Math.sin(wave))
      .multiplyScalar(TOSS.lean)
      .add(dir)
      .normalize();
    return {
      at: new Vector3().lerpVectors(prev, now, alpha).add(off),
      q: this.turned(new Quaternion(), axis, t * TOSS.spin),
      size: r.last ? mix(TOSS.size, GIANT.size, clamp(t / GIANT.grown, 0, 1)) : TOSS.size,
    };
  }

  private caged(c: Catch, alpha: number): Pose {
    const t = this.beat - c.born + alpha - 1;
    const k = spring(t);
    const far = c.n * 2.4 + t * (c.n % 2 ? 0.03 : -0.03);
    const tilt = 0.24 + ((c.n * 7) % MANY) * 0.062 + 0.3 * Math.exp(-t / 7) * Math.cos(t * 0.7);
    const axis = this.n.set(
      Math.sin(tilt) * Math.cos(far),
      Math.cos(tilt),
      Math.sin(tilt) * Math.sin(far),
    );
    const heart = this.v.lerpVectors(this.was, this.heart, alpha);
    const tight = mix(1, TIGHT.k, mix(this.squeezed, this.squeeze, alpha) ** 2);
    const rise = (((c.n * 5) % MANY) / (MANY - 1) - 0.5) * 2 * CAGE.tall * tight;
    const settled = Math.min(1, t / CAGE.land);
    return {
      at: new Vector3(heart.x, heart.y + CAGE.heart + rise, heart.z).lerp(
        this.n.clone().copy(c.from.at).add(heart),
        (1 - settled) ** 2,
      ),
      q: this.turned(new Quaternion(), axis, t * 0.02 + c.n).slerp(c.from.q, (1 - settled) ** 2),
      size: mix(c.from.size * RIM, (CAGE.wide + ((c.n * 5) % MANY) * CAGE.step) * tight, k),
    };
  }

  override draw(s: Scene, alpha: number): void {
    this.props.begin();
    this.show(s, alpha);
    this.props.end();
  }

  private show(s: Scene, alpha: number): void {
    const { props } = this;
    const { team } = s.f;
    for (const c of this.caught) {
      const { at, q, size } = this.caged(c, alpha);
      props.put("hoop", at, q, size);
    }
    for (const { paint, at, v, q, axis, spin, size, age } of this.pieces) {
      const back = alpha - 1;
      const k = size * SCRAP.thick * clamp((SCRAP.life - age) / SCRAP.fade, 0.01, 1);
      props.put(
        paint,
        this.v.copy(at).addScaledVector(v, back),
        this.t.setFromAxisAngle(axis, spin * back).multiply(q),
        k,
      );
    }
    for (const r of this.rounds) {
      const { at, q, size } = this.flying(r, alpha);
      this.buoy(team, at, q, size);
      this.trace(r, at, size, team);
    }
    const now = this.since(s);
    const spawns = s.f.action?.spawns;
    if (now < 0 || !spawns) return;
    const t = now + alpha - 1;
    for (let n = 0; n < MANY; n++) {
      const at = spawns[n]?.at ?? 0;
      if (now >= at) continue;
      const p = this.seated(s, n, t);
      const k = clamp((t - at + REACH) / REACH, 0, 1);
      if (k > 0) p.at.lerp(this.hand(s, n), k * k);
      this.buoy(team, p.at, p.q, p.size);
    }
  }

  private buoy(team: number, at: Vector3, q: Quaternion, size: number): void {
    this.volleys.prop("buoy", team, at, q, size);
    this.props.put("cuffs", at, q, size);
  }

  private hand({ actor }: Scene, n: number): Vector3 {
    return actor.point(n % 2 ? "palm" : "fistR");
  }

  private trace(r: Round, at: Vector3, size: number, team: number): void {
    const { v, age } = r.flight;
    const long = Math.min(age, 4);
    if (long < 1) return;
    this.kit.trails.add(
      [long, long / 2, 0].map((k) => ({ x: at.x - v.x * k, y: at.y - v.y * k, z: at.z - v.z * k })),
      (u) => size * (0.4 + 0.9 * u),
      this.kit.sides.tone(team, 0.9, 0.1),
      (u) => 0.42 * u,
    );
  }

  override clear(): void {
    this.rounds = [];
    this.caught = [];
    this.pieces = [];
    this.from = -1;
    this.free = this.squeeze = this.squeezed = 0;
  }
}
