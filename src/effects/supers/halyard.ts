import { Vector3 } from "three/webgpu";
import { WEAVE } from "#/effects/columns.ts";
import { GLOW } from "#/effects/glows.ts";
import { sail, type Outline } from "#/effects/outline.ts";
import { HEAD, LINE, type Knot } from "#/effects/strokes.ts";
import { frameOf } from "#/effects/torrent.ts";
import { ARC } from "#/effects/trails.ts";
import { clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { groundAt, type Fighter } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { BLAZING, Beamline, HEART, type Jet } from "./beamline.ts";
import type { Scene } from "./showpiece.ts";

const CORD = { thick: 9.2, pluck: 2.2, far: 260 };
const FURL = { from: 16, sails: 4, wide: 10.5, close: 4.6, apart: 21, turn: 0.7 };
const BLAST = { r: 18, keep: 15, gone: 11, pace: 20, ahead: 3, clear: 9 };
const BANDS = { many: 5, apart: 24, wide: 1.08 };
const BURST = { many: 3, from: 9, to: 52, life: 13, every: 3 };
const HOIST = { rise: 5, keep: 34, gone: 24, over: 27, aft: 5, belly: 0.36, lee: 18 };
const MAIN = { side: 1, wide: 0.56, top: 1, curve: 0.62, lift: 0.1, seams: 5 };
const JIB = { side: -1, wide: 0.44, top: 0.84, curve: 1.25, lift: 0.22, seams: 0 };
const ROWS = 16;
const LANES = 7;
const FLAKES = 26;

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

export class Halyard extends Beamline {
  protected readonly hush = 14;
  private mast: Mast | null = null;
  private flakes: Flake[] = [];

  protected outline(turned: number): Outline {
    return (turn, r, pitch) => sail(turn + turned, r, pitch);
  }

  protected landed(s: Scene, jet: Jet, foe: Fighter): void {
    const { kit } = this;
    const { way } = jet;
    const at: V = [foe.x, foe.y + HEART, foe.z];
    jet.to.set(...at).addScaledVector(way, -BLAST.ahead);
    const head = new Vector3(foe.x, foe.y, foe.z);
    this.mast = {
      at: -1,
      foot: new Vector3(at[0], groundAt(s.w.stage, at[0], at[2], foe.y + 3), at[2]),
      way: new Vector3(way.x, 0, way.z).normalize(),
      side: new Vector3(way.z, 0, -way.x).normalize(),
      head,
      was: head.clone(),
      lee: 1,
      up: false,
      torn: false,
    };
    const behind = xyz(jet.to.clone().addScaledVector(way, -4));
    kit.glows.add(GLOW.star, { at: behind, size: 74, color: BLAZING, life: 8, hold: 0.5 });
    kit.sparks(at, 46, 4.6, {
      way: xyz(way),
      spread: 0.55,
      color: kit.sides.tone(s.f.team, 3, 0.5),
      size: 0.3,
      life: 30,
      stretch: 3.4,
    });
    kit.lamps.flash(behind, [0.8, 0.95, 1], 6200, 18);
    kit.quake(...at, 3.8, s.f.slot);
  }

  override tick(s: Scene): void {
    super.tick(s);
    const { jet, mast } = this;
    if (jet) {
      const t = this.beat - jet.at;
      if (t < BLAST.keep) this.streaming(s, jet.to, 1 - (t / BLAST.keep) * 0.4);
      if (t > BLAST.keep + BLAST.gone) this.jet = null;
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
    if (this.jet) this.pour(s, this.jet, alpha);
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

  private cord(s: Scene, alpha: number): void {
    const line = this.taut(s, alpha);
    if (!line) return;
    const { kit } = this;
    const { team } = s.f;
    const { gun, way, long, t, k } = line;
    const [side, up] = frameOf(xyz(way)).map((v) => new Vector3(...v)) as [Vector3, Vector3];
    this.thinned(s, line, CORD.thick, WEAVE.straight);
    const pluck = CORD.pluck * Math.exp(-Math.max(0, t - 2) * 0.17) * Math.min(1, t / 3);
    kit.strokes.line(
      LINE.ray,
      0.2,
      Array.from({ length: 34 }, (_, i): Knot => {
        const u = (i / 33) ** 1.4;
        const wave = pluck * Math.sin(Math.min(1, u * 3) * Math.PI * 3);
        const { x, y, z } = gun
          .clone()
          .addScaledVector(way, u * Math.min(long, CORD.far))
          .addScaledVector(up, wave * Math.cos(t * 1.9))
          .addScaledVector(side, wave * 0.5 * Math.sin(t * 2.3));
        return { x, y, z, run: i };
      }),
      kit.sides.tone(team, 1.7, 0.3),
      () => mix(0.42, 1.5, k),
      () => 1,
      () => 1,
    );
    const u = t / this.hush;
    for (let i = 0; i < FURL.sails; i++) {
      const near = ease(clamp(u * 1.3 - i * 0.1, 0, 1));
      this.hoop(s, {
        at: gun
          .clone()
          .addScaledVector(way, (FURL.from + i * FURL.apart) * (1 - near) + 1.5 + i * 1.6),
        way,
        r: mix(FURL.wide, FURL.close + i * 0.5, near),
        turned: (1 - near) * FURL.turn * (i % 2 ? 1 : -1),
        wide: mix(0.3, 0.5, near),
        alpha: Math.min(1, u * 5) * (0.5 + 0.5 * near),
        heat: 0.3 + 0.7 * near,
      });
    }
    this.brewing(s, gun, 3 + 8 * u * u);
  }

  private pour(s: Scene, b: Jet, alpha: number): void {
    const t = this.beat - b.at + alpha - 1;
    const left = 1 - clamp((t - BLAST.keep) / BLAST.gone, 0, 1);
    const k = Math.min(1, 0.45 + t / 3) * left ** 1.3;
    const reach = this.reach(s, b, alpha);
    if (k <= 0.01 || !reach) return;
    const { gun, tip, way, long } = reach;
    this.lance(s, b, reach, { r: BLAST.r, core: BLAST.r * 0.2, clear: BLAST.clear, k, left });
    const snap = 1 + 0.5 * Math.exp(-t * 0.5) * Math.sin(t * 1.3);
    this.hoop(s, {
      at: gun.clone().addScaledVector(way, 2),
      way,
      r: BLAST.r * 0.5 * snap * (0.35 + 0.65 * Math.min(1, t / 2)) * (0.5 + 0.5 * k),
      wide: 0.6,
      alpha: k,
      heat: 0.8,
    });
    const whole = BANDS.many * BANDS.apart;
    for (let i = 0; i < BANDS.many; i++) {
      const far = (t * BLAST.pace * 0.8 + i * BANDS.apart) % whole;
      if (far > long - 6 || far > t * BLAST.pace) continue;
      this.hoop(s, {
        at: gun.clone().addScaledVector(way, far),
        way,
        r: BLAST.r * BANDS.wide * (1 + (0.12 * far) / whole),
        wide: 0.6,
        alpha: k * clamp((far - 12) / 16, 0, 1),
        heat: 0.35,
      });
    }
    if (b.hit < 0) return;
    const since = this.beat - b.hit + alpha - 1;
    for (let i = 0; i < BURST.many; i++) {
      const u = (since - i * BURST.every) / BURST.life;
      if (u <= 0 || u >= 1) continue;
      this.hoop(s, {
        at: tip.clone().addScaledVector(way, -1 - i * 1.5),
        way,
        r: mix(BURST.from, BURST.to, 1 - (1 - u) ** 2.4),
        turned: i * 0.35,
        wide: mix(1.5, 0.3, u),
        alpha: (1 - u) ** 0.9,
        heat: 0.5,
      });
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
    super.clear();
    this.mast = null;
    this.flakes = [];
  }
}
