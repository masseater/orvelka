import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { SHAFT } from "#/effects/beams.ts";
import { WEAVE } from "#/effects/columns.ts";
import { GLOW } from "#/effects/glows.ts";
import { outlined, sail, type Outline } from "#/effects/outline.ts";
import { HEAD, LINE, type Knot } from "#/effects/strokes.ts";
import { frameOf } from "#/effects/torrent.ts";
import { ARC } from "#/effects/trails.ts";
import type { V } from "#/render/index.ts";
import { groundAt, type Shot, type SimEvent } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { Showpiece, type Round, type Scene } from "./showpiece.ts";

const HEART = 9.5;
const CORD = { from: 14, taut: 5, thick: 9.2, pluck: 2.2, far: 260 };
const FURL = { from: 16, sails: 4, wide: 10.5, close: 4.6, apart: 21, turn: 0.7 };
const BLAST = { r: 18, keep: 15, gone: 11, pace: 20, ahead: 3, clear: 9 };
const BANDS = { many: 5, apart: 24, wide: 1.08 };
const BURST = { many: 3, from: 9, to: 52, life: 13, every: 3 };
const HOIST = { rise: 5, keep: 34, gone: 24, over: 27, aft: 5, belly: 0.36, lee: 18 };
const MAIN = { side: 1, wide: 0.56, top: 1, curve: 0.62, lift: 0.1, seams: 5 };
const JIB = { side: -1, wide: 0.44, top: 0.84, curve: 1.25, lift: 0.22, seams: 0 };
const ROWS = 16;
const LANES = 7;
const FINE = 90;
const FLAKES = 26;
const WHITE: V = [5.4, 5, 4.4];

interface Blast {
  at: number;
  from: Vector3;
  to: Vector3;
  way: Vector3;
  id: number;
  hit: number;
}

interface Mast {
  at: number;
  foot: Vector3;
  way: Vector3;
  side: Vector3;
  head: Vector3;
  was: Vector3;
  lee: number;
  up: boolean;
  torn: boolean;
}

interface Flake {
  at: Vector3;
  v: Vector3;
  way: Vector3;
  size: number;
  age: number;
  life: number;
}

type Cut = typeof MAIN | typeof JIB;
type Point = readonly [h: number, v: number];

const SEAM = 12;

function canvas(m: Mast, head: Vector3, cut: Cut, h: number, v: number, t: number): Vector3 {
  const tall = head.y - m.foot.y + HOIST.over;
  const wide = tall * cut.wide;
  const chord = (wide * (1 - h) ** cut.curve + 0.4) * v;
  const swell = Math.sin(Math.PI * v * 0.9) * Math.sin(Math.PI * (0.24 + 0.7 * h));
  const flap = 0.02 * tall * Math.sin(v * 5 - t * 0.55 + h * 4) * v;
  const at = new Vector3().lerpVectors(m.foot, head, h * cut.top);
  at.y += h * cut.top * HOIST.over + 2 + cut.lift * wide * v * v * (1 - h);
  return at
    .addScaledVector(m.side, chord * cut.side)
    .addScaledVector(m.way, (HOIST.aft + swell * wide * HOIST.belly) * m.lee + flap);
}

const leaned =
  (turned: number): Outline =>
  (turn, r, pitch) =>
    sail(turn + turned, r, pitch);

export class Halyard extends Showpiece {
  private beat = 0;
  private blast: Blast | null = null;
  private mast: Mast | null = null;
  private flakes: Flake[] = [];

  override takes({ spec }: Shot): boolean {
    return spec.look !== "laser";
  }

  override fired(s: Scene, r: Round): void {
    if (!r.last) return;
    const { kit } = this;
    const { dir, id, now } = r.flight;
    const way = dir.clone();
    this.blast = { at: this.beat, from: r.from.clone(), to: now.clone(), way, id, hit: -1 };
    kit.lamps.flash(xyz(r.from), kit.sides.rgb(s.f.team), 1200, 12);
    kit.quake(s.f.x, s.f.y, s.f.z, 2.6, s.f.slot);
  }

  override struck(s: Scene, e: SimEvent, r: Round | undefined): void {
    const { blast, kit } = this;
    if (!r?.last || !blast || s.foe?.slot !== e.a) return;
    blast.hit = this.beat;
    const at: V = [s.foe.x, s.foe.y + HEART, s.foe.z];
    blast.to.set(...at).addScaledVector(blast.way, -BLAST.ahead);
    const side = new Vector3(blast.way.z, 0, -blast.way.x).normalize();
    const foot = new Vector3(at[0], groundAt(s.w.stage, at[0], at[2], s.foe.y + 3), at[2]);
    const head = new Vector3(s.foe.x, s.foe.y, s.foe.z);
    this.mast = {
      at: -1,
      foot,
      way: new Vector3(blast.way.x, 0, blast.way.z).normalize(),
      side,
      head,
      was: head.clone(),
      lee: 1,
      up: false,
      torn: false,
    };
    const behind = blast.to.clone().addScaledVector(blast.way, -4);
    kit.glows.add(GLOW.star, { at: xyz(behind), size: 74, color: WHITE, life: 8, hold: 0.5 });
    kit.sparks(at, 46, 4.6, {
      way: xyz(blast.way),
      spread: 0.55,
      color: kit.sides.tone(s.f.team, 3, 0.5),
      size: 0.3,
      life: 30,
      stretch: 3.4,
    });
    kit.lamps.flash(xyz(behind), [0.8, 0.95, 1], 6200, 18);
    kit.quake(...at, 3.8, s.f.slot);
  }

  private streaming(s: Scene, { way, to, from }: Blast, k: number): void {
    const { kit } = this;
    const { stage } = s.w;
    const side = new Vector3(way.z, 0, -way.x).normalize();
    for (let i = 0; i < 5; i++) {
      const a = kit.r(Math.PI);
      const out = kit.r(13, 8);
      const off = side
        .clone()
        .multiplyScalar(Math.cos(a) * out)
        .add(new Vector3(0, Math.sin(a) * out, 0));
      kit.glows.add(GLOW.streak, {
        at: xyz(to.clone().add(off)),
        vel: xyz(way.clone().multiplyScalar(3.4).addScaledVector(off, 0.09)),
        size: 0.34,
        color: i % 3 ? kit.sides.tone(s.f.team, 2.4, 0.4) : WHITE,
        life: 13,
        drag: 0.97,
        stretch: 3.6,
        hold: 0.7,
        alpha: k,
      });
    }
    const far = kit.r(from.distanceTo(to), 8);
    const base = from.clone().addScaledVector(way, far);
    for (const edge of [-1, 1]) {
      const [x, z] = [base.x + side.x * edge * 9, base.z + side.z * edge * 9];
      const floor = groundAt(stage, x, z, base.y);
      if (base.y - floor > 30) continue;
      kit.puffs([x, floor, z], 1, { stage, size: 4.2, speed: 1.2, up: 0.4, alpha: 0.5, life: 36 });
      kit.spume([x, floor, z], 3, {
        stage,
        way: [side.x * edge * 0.7, 1, side.z * edge * 0.7],
        speed: 1.9,
        size: 2.4,
        spread: 0.5,
        life: 36,
      });
    }
  }

  override tick(s: Scene): void {
    this.beat++;
    const { blast, mast } = this;
    if (this.since(s) === this.closing(s) - CORD.from)
      for (const { flight, look } of this.rounds)
        if (look === "laser") this.volleys.stage(flight.id, true);
    if (blast) {
      const t = this.beat - blast.at;
      const round = this.rounds.find((r) => r.flight.id === blast.id);
      if (round && blast.hit < 0) blast.to.copy(round.flight.now).add(round.flight.off);
      if (this.since(s) >= 0) blast.from.copy(s.actor.point("gun"));
      if (t < BLAST.keep) this.streaming(s, blast, 1 - (t / BLAST.keep) * 0.4);
      if (t > BLAST.keep + BLAST.gone) this.blast = null;
    }
    if (mast) this.raise(s, mast);
    this.flakes = this.flakes.filter((q) => ++q.age < q.life);
    for (const q of this.flakes) {
      q.at.add(q.v);
      q.v.multiplyScalar(0.95).setY(q.v.y * 0.98 - 0.012);
      q.way.addScaledVector(q.v, 0.12).normalize();
    }
  }

  private raise(s: Scene, m: Mast): void {
    const { foe } = s;
    m.was.copy(m.head);
    if (!foe || foe.hitstop > 0) return;
    if (m.at < 0) {
      m.at = this.beat;
      m.up = true;
      this.kit.skirt(xyz(m.foot), 26, { stage: s.w.stage, tall: 5, alpha: 0.5, life: 34 });
    }
    if (m.up && foe.vy > 0) m.head.set(foe.x, foe.y, foe.z);
    else m.up = false;
    const t = this.beat - m.at;
    if (t >= HOIST.keep && !m.torn) {
      m.torn = true;
      this.tear(m);
    }
    if (t > HOIST.keep + HOIST.gone) this.mast = null;
  }

  private tear(m: Mast): void {
    const { kit } = this;
    for (let i = 0; i < FLAKES; i++) {
      const cut = i % 3 ? MAIN : JIB;
      this.flakes.push({
        at: canvas(m, m.head, cut, kit.r(1, 0), kit.r(1, 0), 0),
        v: m.way
          .clone()
          .multiplyScalar(kit.r(0.9, 0.35))
          .addScaledVector(m.side, kit.r(0.35) * cut.side)
          .setY(kit.r(0.5, 0.05)),
        way: new Vector3(...kit.around()).normalize(),
        size: kit.r(1, 0.5),
        age: 0,
        life: Math.round(kit.r(46, 26)),
      });
    }
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.cord(s, alpha);
    if (this.blast) this.pour(s, this.blast, alpha);
    if (this.mast && this.mast.at >= 0) this.sails(s, this.mast, alpha, eye);
    for (const q of this.flakes) {
      const u = (q.age + alpha - 1) / q.life;
      this.kit.strokes.head(
        HEAD.sail,
        q.at.clone().addScaledVector(q.v, alpha - 1),
        q.way,
        q.size,
        q.size * 1.5,
        this.kit.sides.tone(s.f.team, 1.5, 0.3),
        (1 - u) ** 1.2,
        0.8,
      );
    }
  }

  private frame(
    s: Scene,
    at: Vector3,
    way: Vector3,
    r: number,
    turned: number,
    wide: number,
    alpha: number,
    heat: number,
  ): void {
    if (alpha <= 0.01) return;
    const { kit } = this;
    kit.strokes.line(
      LINE.ray,
      0.3,
      outlined(leaned(turned), xyz(at), xyz(way), r, 0, r > 30 ? FINE : undefined),
      kit.sides.tone(s.f.team, 1.5, 0.15),
      () => wide,
      () => alpha,
      () => heat,
    );
  }

  private closing({ f }: Scene): number {
    return f.action?.spawns?.at(-1)?.at ?? 0;
  }

  private cord(s: Scene, alpha: number): void {
    const now = this.since(s);
    const t = now + alpha - 1 - (this.closing(s) - CORD.from);
    const beam = this.rounds.find((r) => r.look === "laser");
    const shot = beam && s.w.shots.find((q) => q.id === beam.flight.id);
    if (now < 0 || now >= this.closing(s) || t < 0 || !beam || !shot) return;
    const { kit } = this;
    const { team } = s.f;
    const gun = s.actor.point("gun");
    const way = beam.flight.dir.clone();
    const [side, up] = frameOf(xyz(way)).map((v) => new Vector3(...v)) as [Vector3, Vector3];
    const k = 1 - ease(t / CORD.taut);
    const end = gun.clone().addScaledVector(way, shot.length);
    if (k > 0.01)
      kit.columns.put(
        xyz(gun),
        xyz(end),
        CORD.thick * (0.08 + 0.92 * k),
        kit.sides.tone(team, 1.2),
        k,
        WEAVE.straight,
        shot.id * 0.137,
      );
    const ring = CORD.pluck * Math.exp(-Math.max(0, t - 2) * 0.17) * Math.min(1, t / 3);
    kit.strokes.line(
      LINE.ray,
      0.2,
      Array.from({ length: 34 }, (_, i): Knot => {
        const u = (i / 33) ** 1.4;
        const wave = ring * Math.sin(Math.min(1, u * 3) * Math.PI * 3);
        const { x, y, z } = gun
          .clone()
          .addScaledVector(way, u * Math.min(shot.length, CORD.far))
          .addScaledVector(up, wave * Math.cos(t * 1.9))
          .addScaledVector(side, wave * 0.5 * Math.sin(t * 2.3));
        return { x, y, z, run: i };
      }),
      kit.sides.tone(team, 1.7, 0.3),
      () => mix(0.42, 1.5, k),
      () => 1,
      () => 1,
    );
    const u = t / CORD.from;
    for (let i = 0; i < FURL.sails; i++) {
      const near = ease(clamp(u * 1.3 - i * 0.1, 0, 1));
      this.frame(
        s,
        gun.clone().addScaledVector(way, (FURL.from + i * FURL.apart) * (1 - near) + 1.5 + i * 1.6),
        way,
        mix(FURL.wide, FURL.close + i * 0.5, near),
        (1 - near) * FURL.turn * (i % 2 ? 1 : -1),
        mix(0.3, 0.5, near),
        Math.min(1, u * 5) * (0.5 + 0.5 * near),
        0.3 + 0.7 * near,
      );
    }
    kit.glows.add(GLOW.orb, {
      at: xyz(gun),
      size: 3 + 8 * u * u,
      color: kit.sides.tone(team, 2.2, 0.4),
      life: 1,
      alpha: 0.8,
      hold: 0.6,
    });
  }

  private pour(s: Scene, b: Blast, alpha: number): void {
    const { kit } = this;
    const { team } = s.f;
    const t = this.beat - b.at + alpha - 1;
    const left = 1 - clamp((t - BLAST.keep) / BLAST.gone, 0, 1);
    const k = Math.min(1, 0.45 + t / 3) * left ** 1.3;
    if (k <= 0.01) return;
    const live = b.hit < 0 ? this.rounds.find((r) => r.flight.id === b.id) : undefined;
    const from = this.since(s) >= 0 ? s.actor.point("gun") : b.from.clone();
    const to = live
      ? new Vector3().lerpVectors(live.flight.prev, live.flight.now, alpha).add(live.flight.off)
      : b.to.clone();
    const long = from.distanceTo(to);
    if (long < 1) return;
    const way = to.clone().sub(from).normalize();
    const tone = kit.sides.tone(team, 1.25);
    kit.columns.put(
      xyz(from.clone().addScaledVector(way, Math.min(long * 0.5, BLAST.clear))),
      xyz(to),
      BLAST.r * (0.12 + 0.88 * k),
      tone,
      0.25 + 0.75 * k,
      WEAVE.straight,
      b.id * 0.137,
    );
    kit.beams.put(
      xyz(from),
      xyz(to),
      BLAST.r * 0.2 * k + 0.1,
      kit.sides.tone(team, 2.4, 0.45),
      SHAFT.blade,
      left,
      b.id * 0.21,
    );
    const snap = 1 + 0.5 * Math.exp(-t * 0.5) * Math.sin(t * 1.3);
    this.frame(
      s,
      from.clone().addScaledVector(way, 2),
      way,
      BLAST.r * 0.5 * snap * (0.35 + 0.65 * Math.min(1, t / 2)) * (0.5 + 0.5 * k),
      0,
      0.6,
      k,
      0.8,
    );
    const whole = BANDS.many * BANDS.apart;
    for (let i = 0; i < BANDS.many; i++) {
      const far = (t * BLAST.pace * 0.8 + i * BANDS.apart) % whole;
      if (far > long - 6 || far > t * BLAST.pace) continue;
      this.frame(
        s,
        from.clone().addScaledVector(way, far),
        way,
        BLAST.r * BANDS.wide * (1 + (0.12 * far) / whole),
        0,
        0.6,
        k * clamp((far - 12) / 16, 0, 1),
        0.35,
      );
    }
    if (b.hit < 0) return;
    const since = this.beat - b.hit + alpha - 1;
    for (let i = 0; i < BURST.many; i++) {
      const u = (since - i * BURST.every) / BURST.life;
      if (u <= 0 || u >= 1) continue;
      this.frame(
        s,
        to.clone().addScaledVector(way, -1 - i * 1.5),
        way,
        mix(BURST.from, BURST.to, 1 - (1 - u) ** 2.4),
        i * 0.35,
        mix(1.5, 0.3, u),
        (1 - u) ** 0.9,
        0.5,
      );
    }
  }

  private sails(s: Scene, m: Mast, alpha: number, eye: Vector3): void {
    const { kit } = this;
    const { team } = s.f;
    const t = this.beat - m.at + alpha - 1;
    const k = ease(t / HOIST.rise) * (1 - ease((t - HOIST.keep) / HOIST.gone));
    if (k <= 0.01) return;
    const head = new Vector3().lerpVectors(m.was, m.head, alpha);
    m.lee = -clamp(eye.clone().sub(head).dot(m.way) / HOIST.lee, -1, 1);
    for (const cut of [MAIN, JIB]) {
      const at = (h: number, v: number): V => xyz(canvas(m, head, cut, h, v, t));
      kit.arcs.sheet(
        ROWS,
        LANES,
        (i, v) => at(i / (ROWS - 1), v),
        kit.sides.tone(team, 1.5, 0.25),
        ARC.slash,
        cut.wide,
        () => 0.86 * k,
        (i) => 1 - 0.3 * (i / (ROWS - 1)),
      );
      const seam = (from: Point, to: Point, wide: number, bright: number): void =>
        kit.strokes.line(
          LINE.ray,
          0.4,
          Array.from({ length: SEAM }, (_, i) => {
            const u = i / (SEAM - 1);
            const [x, y, z] = at(mix(from[0], to[0], u), mix(from[1], to[1], u));
            return { x, y, z, run: i };
          }),
          kit.sides.tone(team, 1.6, 0.2),
          () => wide,
          () => k * bright,
          () => 0.7 * bright,
        );
      seam([0, 0], [1, 0], 0.6, 1);
      seam([0, 0], [0, 1], 0.45, 1);
      seam([0, 1], [1, 1], 0.45, 1);
      for (let i = 1; i <= cut.seams; i++) {
        const h = i / (cut.seams + 1);
        seam([h, 0], [h, 1], 0.3, 0.6);
      }
    }
  }

  override clear(): void {
    this.blast = this.mast = null;
    this.flakes = [];
  }
}
