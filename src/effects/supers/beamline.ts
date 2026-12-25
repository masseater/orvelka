import { Vector3 } from "three/webgpu";
import { SHAFT } from "#/effects/beams.ts";
import { WEAVE } from "#/effects/columns.ts";
import { GLOW } from "#/effects/glows.ts";
import { outlined, type Outline } from "#/effects/outline.ts";
import { LINE } from "#/effects/strokes.ts";
import { ease } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { groundAt, type Fighter, type Shot, type SimEvent } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { Showpiece, type Round, type Scene } from "./showpiece.ts";

export const HEART = 9.5;
export const BLAZING: V = [5.4, 5, 4.4];
const ROUNDED = 9;
const FINE = 72;
const DRAWN = 5;

export interface Jet {
  at: number;
  hit: number;
  id: number;
  way: Vector3;
  from: Vector3;
  to: Vector3;
}

export interface Taut {
  gun: Vector3;
  way: Vector3;
  long: number;
  t: number;
  k: number;
}

interface Reach {
  gun: Vector3;
  tip: Vector3;
  way: Vector3;
  long: number;
}

interface Bore {
  r: number;
  core: number;
  clear: number;
  k: number;
  left: number;
}

interface Hoop {
  at: Vector3;
  way: Vector3;
  r: number;
  turned?: number;
  wide: number;
  alpha: number;
  heat: number;
}

export abstract class Beamline extends Showpiece {
  protected beat = 0;
  protected jet: Jet | null = null;
  protected abstract readonly hush: number;

  protected abstract outline(turned: number): Outline;
  protected abstract landed(s: Scene, j: Jet, foe: Fighter): void;

  override takes({ spec }: Shot): boolean {
    return spec.look !== "laser";
  }

  protected closing({ f }: Scene): number {
    return f.action?.spawns?.at(-1)?.at ?? 0;
  }

  override fired(s: Scene, r: Round): void {
    if (!r.last) return;
    const { dir, id, now } = r.flight;
    this.jet = {
      at: this.beat,
      hit: -1,
      id,
      way: dir.clone(),
      from: r.from.clone(),
      to: now.clone(),
    };
    this.kit.lamps.flash(xyz(r.from), this.kit.sides.rgb(s.f.team), 1200, 12);
    this.kit.quake(s.f.x, s.f.y, s.f.z, 2.6, s.f.slot);
  }

  override struck(s: Scene, e: SimEvent): void {
    const { foe } = s;
    const { jet } = this;
    if (!jet || jet.hit >= 0 || foe?.slot !== e.a || foe.hitstop <= 0) return;
    jet.hit = this.beat;
    this.landed(s, jet, foe);
  }

  override tick(s: Scene): void {
    this.beat++;
    if (this.since(s) === this.closing(s) - this.hush)
      for (const { flight, look } of this.rounds)
        if (look === "laser") this.volleys.stage(flight.id, true);
    const { jet } = this;
    if (!jet) return;
    const flight = this.rounds.find((r) => r.flight.id === jet.id)?.flight;
    if (flight && (jet.hit < 0 || flight.spec.pierce)) jet.to.copy(flight.now).add(flight.off);
    if (this.since(s) >= 0) jet.from.copy(s.actor.point("gun"));
  }

  protected taut(s: Scene, alpha: number): Taut | null {
    const now = this.since(s);
    const t = now + alpha - 1 - (this.closing(s) - this.hush);
    const beam = this.rounds.find((r) => r.look === "laser");
    const shot = beam && s.w.shots.find((q) => q.id === beam.flight.id);
    if (now < 0 || now >= this.closing(s) || t < 0 || !beam || !shot) return null;
    return {
      gun: s.actor.point("gun"),
      way: beam.flight.dir.clone(),
      long: shot.length,
      t,
      k: 1 - ease(t / DRAWN),
    };
  }

  protected thinned(
    s: Scene,
    { gun, way, long, k }: Taut,
    thick: number,
    weave: number,
    from = gun,
  ): void {
    if (k <= 0.01) return;
    this.kit.columns.put(
      xyz(from),
      xyz(gun.clone().addScaledVector(way, long)),
      thick * (0.08 + 0.92 * k),
      this.kit.sides.tone(s.f.team, 1.2),
      k,
      weave,
      this.beat * 0.0137,
    );
  }

  protected brewing(s: Scene, gun: Vector3, size: number): void {
    this.kit.glows.add(GLOW.orb, {
      at: xyz(gun),
      size,
      color: this.kit.sides.tone(s.f.team, 2.2, 0.4),
      life: 1,
      alpha: 0.8,
      hold: 0.6,
    });
  }

  protected reach(s: Scene, j: Jet, alpha: number): Reach | null {
    const flight = this.rounds.find((r) => r.flight.id === j.id)?.flight;
    const flying = flight && (j.hit < 0 || flight.spec.pierce);
    const gun = this.since(s) >= 0 ? s.actor.point("gun") : j.from.clone();
    const tip = flying
      ? new Vector3().lerpVectors(flight.prev, flight.now, alpha).add(flight.off)
      : j.to.clone();
    const long = gun.distanceTo(tip);
    return long < 1 ? null : { gun, tip, way: tip.clone().sub(gun).normalize(), long };
  }

  protected lance(s: Scene, { id }: Jet, { gun, tip, way, long }: Reach, bore: Bore): void {
    const { kit } = this;
    const { r, core, clear, k, left } = bore;
    kit.columns.put(
      xyz(gun.clone().addScaledVector(way, Math.min(long * 0.5, clear))),
      xyz(tip),
      r * (0.12 + 0.88 * k),
      kit.sides.tone(s.f.team, 1.25),
      0.25 + 0.75 * k,
      WEAVE.straight,
      id * 0.137,
    );
    kit.beams.put(
      xyz(gun),
      xyz(tip),
      core * k + 0.1,
      kit.sides.tone(s.f.team, 2.4, 0.45),
      SHAFT.blade,
      left,
      id * 0.21,
    );
  }

  protected hoop(s: Scene, { at, way, r, turned = 0, wide, alpha, heat }: Hoop): void {
    if (alpha <= 0.01) return;
    this.kit.strokes.line(
      LINE.ray,
      0.3,
      outlined(this.outline(turned), xyz(at), xyz(way), r, 0, r > ROUNDED ? FINE : undefined),
      this.kit.sides.tone(s.f.team, 1.5, 0.15),
      () => wide,
      () => alpha,
      () => heat,
    );
  }

  protected streaming(s: Scene, at: Vector3, k: number): void {
    const { kit, jet } = this;
    if (!jet) return;
    const { way, from } = jet;
    const side = new Vector3(way.z, 0, -way.x).normalize();
    for (let i = 0; i < 5; i++) {
      const a = kit.r(Math.PI);
      const out = kit.r(13, 8);
      const off = side
        .clone()
        .multiplyScalar(Math.cos(a) * out)
        .add(new Vector3(0, Math.sin(a) * out, 0));
      kit.glows.add(GLOW.streak, {
        at: xyz(at.clone().add(off)),
        vel: xyz(way.clone().multiplyScalar(3.4).addScaledVector(off, 0.09)),
        size: 0.34,
        color: i % 3 ? kit.sides.tone(s.f.team, 2.4, 0.4) : BLAZING,
        life: 13,
        drag: 0.97,
        stretch: 3.6,
        hold: 0.7,
        alpha: k,
      });
    }
    const far = kit.r(from.distanceTo(at), 8);
    const base = from.clone().addScaledVector(way, far);
    for (const edge of [-1, 1]) this.wake(s, base, side, edge * 9);
  }

  protected wake({ w: { stage } }: Scene, base: Vector3, side: Vector3, out: number): void {
    const { kit } = this;
    const [x, z] = [base.x + side.x * out, base.z + side.z * out];
    const floor = groundAt(stage, x, z, base.y);
    const edge = Math.sign(out);
    if (base.y - floor > 30) return;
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

  override clear(): void {
    this.jet = null;
  }
}
