import { Vector3 } from "three/webgpu";
import { SHAFT } from "#/effects/beams.ts";
import { WEAVE } from "#/effects/columns.ts";
import { GLOW } from "#/effects/glows.ts";
import { BEHIND } from "#/effects/kit.ts";
import { ring, type Outline } from "#/effects/outline.ts";
import { LINE } from "#/effects/strokes.ts";
import { frameOf } from "#/effects/torrent.ts";
import { ARC } from "#/effects/trails.ts";
import { TAU, clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { groundAt, type Fighter } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { BLAZING, Beamline, HEART, type Jet, type Taut } from "./beamline.ts";
import type { Round, Scene } from "./showpiece.ts";

const FLOOD = { thick: 13.8, r: 13.7, pace: 8, gap: 82 };
const LENS = { ahead: 10, step: 0.9, spokes: 8, turn: 0.9 };
const RADII = [12, 9.7, 7.4, 5.1, 2.8];
const SEATED = [6, 8, 10, 12, 13.5];
const NEEDLE = { r: 3, core: 1.5, clear: 6, keep: 16, gone: 9 };
const RIDE = { pace: 22, gap: 1.3, thin: 1.2, open: 0.3, fade: 110 };
const CONE = { rays: 16, fine: 0.3 };
const EXIT = { held: 12, gone: 12, far: 78, open: 0.3, rays: 13, clear: 5 };
const ECHO = { radii: [4, 8.5, 13, 17.5, 22], every: 2, life: 78, fine: 0.0036 };
const BLIND = 110;
const ROWS = 33;
const GOLDEN = 2.4;

const spot = (at: Vector3, way: Vector3, turn: number, r: number): Vector3 => {
  const [side, up] = frameOf(xyz(way));
  return at
    .clone()
    .addScaledVector(new Vector3(...side), Math.cos(turn) * r)
    .addScaledVector(new Vector3(...up), Math.sin(turn) * r);
};

export class Fresnel extends Beamline {
  protected readonly hush = 18;
  private readonly focus = new Vector3();

  protected outline(): Outline {
    return ring;
  }

  private aim({ foe }: Scene, gun: Vector3, way: Vector3): Vector3 {
    return foe ? new Vector3(foe.x, foe.y + HEART, foe.z) : gun.clone().addScaledVector(way, BLIND);
  }

  override fired(s: Scene, r: Round): void {
    super.fired(s, r);
    if (r.last) this.focus.copy(this.aim(s, r.from, r.flight.dir));
  }

  protected landed(s: Scene, { way }: Jet, foe: Fighter): void {
    const { kit } = this;
    this.focus.set(foe.x, foe.y + HEART, foe.z);
    const at = xyz(this.focus);
    kit.glows.add(GLOW.star, {
      at,
      size: 70,
      color: BLAZING,
      life: 9,
      hold: 0.5,
      front: -BEHIND,
    });
    kit.sparks(at, 40, 5.4, {
      way: xyz(way),
      spread: 0.34,
      color: kit.sides.tone(s.f.team, 3, 0.5),
      size: 0.3,
      life: 30,
      stretch: 3.8,
    });
    kit.lamps.flash(at, [0.8, 0.95, 1], 5200, 16);
    kit.quake(...at, 3.4, s.f.slot);
  }

  override tick(s: Scene): void {
    super.tick(s);
    const { jet, kit } = this;
    if (!jet) return;
    const t = this.beat - jet.at;
    if (t > NEEDLE.keep + ECHO.life) this.jet = null;
    if (jet.hit < 0) return;
    const since = this.beat - jet.hit;
    if (since < EXIT.held + 4) this.streaming(s, this.focus, since / EXIT.held);
    if (since === EXIT.held) this.release(s, jet);
    if (since < EXIT.held && since % 3 === 0)
      kit.glows.add(GLOW.star, {
        at: xyz(this.focus),
        size: 26 + since * 2,
        color: BLAZING,
        life: 4,
        hold: 0.6,
        front: -BEHIND,
      });
  }

  private release(s: Scene, { way }: Jet): void {
    const { kit, focus } = this;
    const { stage } = s.w;
    const side = new Vector3(way.z, 0, -way.x).normalize();
    kit.skirt([focus.x, groundAt(stage, focus.x, focus.z, focus.y), focus.z], 30, {
      stage,
      tall: 5,
      alpha: 0.5,
      life: 34,
    });
    kit.lamps.flash(xyz(focus), [0.8, 0.95, 1], 5200, 14);
    kit.quake(focus.x, focus.y, focus.z, 3.6, s.f.slot);
    for (let i = 0; i < 6; i++)
      kit.after(1 + i * 2, () => {
        const base = focus.clone().addScaledVector(way, 14 + i * 13);
        for (const edge of [-1, 1]) this.wake(s, base, side, edge * (9 + i * 3));
      });
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    const line = this.taut(s, alpha);
    if (line) this.bundle(s, line);
    if (!this.jet) return;
    this.pierce(s, this.jet, alpha);
    if (this.jet.hit >= 0) this.beyond(s, this.jet, alpha, eye);
  }

  private bundle(s: Scene, line: Taut): void {
    const { kit } = this;
    const { gun, way, t, k, long } = line;
    const { team } = s.f;
    this.thinned(s, line, FLOOD.thick, WEAVE.ringed, s.actor.point("lens").lerp(gun, 1 - k));
    kit.beams.put(
      xyz(gun),
      xyz(gun.clone().addScaledVector(way, long)),
      mix(0.34, 2, k),
      kit.sides.tone(team, 2, 0.4),
      SHAFT.blade,
      1,
      0.3,
    );
    const ran = this.closing(s) - this.hush - s.f.action!.start;
    const out = RADII.map(
      (_, i) => (ran * FLOOD.pace + i * FLOOD.gap) % (RADII.length * FLOOD.gap),
    ).toSorted((a, b) => a - b);
    for (const [i, r] of RADII.entries()) {
      const u = ease(t / SEATED[i]!);
      const lag = t - SEATED[i]!;
      const flash = lag < 0 ? 0 : Math.exp(-lag * 0.4);
      const far = mix(out[i]! + FLOOD.pace * Math.min(t, 2.5), LENS.ahead + i * LENS.step, u);
      const at = gun.clone().addScaledVector(way, far);
      this.hoop(s, {
        at,
        way,
        r: mix(FLOOD.r, r, u),
        wide: mix(0.36, 0.42, u) + flash,
        alpha: 1,
        heat: mix(0.28, 0.6, u) + 0.4 * flash,
      });
      if (lag >= 0) this.glass(s, at, way, i, 0.4 + 0.5 * flash);
    }
    this.spokes(s, gun, way, t, ease((t - SEATED[1]!) / 5));
    const near = clamp((t - SEATED[3]!) / 4, 0, 1);
    if (near > 0) this.cone(s, gun, way, this.aim(s, gun, way), near * 0.5);
    this.brewing(s, gun, 3 + 9 * (t / this.hush) ** 2);
  }

  private glass(s: Scene, at: Vector3, way: Vector3, i: number, alpha: number): void {
    const [outer, inner] = [RADII[i]!, RADII[i + 1] ?? 0.4];
    this.kit.arcs.sheet(
      ROWS,
      4,
      (row, v) =>
        xyz(
          spot(at, way, (row / (ROWS - 1)) * TAU, mix(inner, outer, v)).addScaledVector(
            way,
            (1 - v) * LENS.step,
          ),
        ),
      this.kit.sides.tone(s.f.team, 1.2, 0.2),
      ARC.slash,
      0.2 + i * 0.17,
      () => alpha,
      () => 1,
    );
  }

  private spokes(s: Scene, gun: Vector3, way: Vector3, t: number, k: number): void {
    if (k <= 0.01) return;
    const at = gun.clone().addScaledVector(way, LENS.ahead);
    for (let i = 0; i < LENS.spokes; i++) {
      const turn = (i / LENS.spokes) * TAU + LENS.turn * (1 - ease(t / this.hush));
      this.kit.strokes.line(
        LINE.ray,
        0.3,
        [RADII.at(-1)!, RADII[0]!].map((r, run) => {
          const { x, y, z } = spot(at, way, turn, r);
          return { x, y, z, run };
        }),
        this.kit.sides.tone(s.f.team, 1.4, 0.15),
        () => 0.26,
        () => k * 0.8,
        () => 0.4,
      );
    }
  }

  private cone(s: Scene, gun: Vector3, way: Vector3, focus: Vector3, k: number): void {
    const { kit } = this;
    const at = gun.clone().addScaledVector(way, LENS.ahead);
    for (let i = 0; i < CONE.rays; i++)
      kit.beams.put(
        xyz(spot(at, way, (i / CONE.rays) * TAU, RADII[i % 2]!)),
        xyz(focus),
        CONE.fine,
        kit.sides.tone(s.f.team, 1.8, 0.3),
        SHAFT.blade,
        k,
        i * 0.31,
      );
    kit.arcs.sheet(
      ROWS,
      6,
      (row, v) => xyz(spot(at, way, (row / (ROWS - 1)) * TAU, RADII[0]!).lerp(focus, v)),
      kit.sides.tone(s.f.team, 1.2, 0.1),
      ARC.slash,
      0.6,
      () => k * 0.4,
      () => 1,
    );
  }

  private pierce(s: Scene, j: Jet, alpha: number): void {
    const t = this.beat - j.at + alpha - 1;
    const left = 1 - clamp((t - NEEDLE.keep) / NEEDLE.gone, 0, 1);
    const reach = this.reach(s, j, alpha);
    if (left <= 0 || !reach) return;
    const { gun, way, long } = reach;
    this.lance(s, j, reach, { ...NEEDLE, k: Math.min(1, 0.5 + t / 3) * left ** 1.3, left });
    const melt = Math.exp(-t * 0.3);
    this.cone(s, gun, way, this.focus, left * Math.max(melt, 0.35));
    const focal = gun.distanceTo(this.focus);
    for (const [i, r] of RADII.entries()) {
      const near = LENS.ahead + i * LENS.step;
      const far = near + Math.max(0, t - i * RIDE.gap) * RIDE.pace;
      const past = far - focal;
      if (far > long && far > near) continue;
      const at = gun.clone().addScaledVector(way, far);
      this.hoop(s, {
        at,
        way,
        r:
          past < 0
            ? mix(r, RIDE.thin, (far - near) / Math.max(1, focal - near))
            : RIDE.thin + past * RIDE.open,
        wide: 0.5 + 0.5 * melt,
        alpha: past < 0 ? 1 : clamp(1 - past / RIDE.fade, 0, 1),
        heat: 0.7,
      });
      if (melt > 0.05 && far === near) this.glass(s, at, way, i, 0.9);
    }
  }

  private beyond(s: Scene, j: Jet, alpha: number, eye: Vector3): void {
    const { kit, focus } = this;
    const { team } = s.f;
    const { way } = j;
    const since = this.beat - j.hit + alpha - 1;
    const k =
      since < EXIT.held
        ? 0.5 + (0.5 * since) / EXIT.held
        : Math.max(0, 1 - (since - EXIT.held) / EXIT.gone) ** 1.3;
    const reach = EXIT.far * (1 - Math.exp(-since * 0.35)) * (since < EXIT.held ? 0.7 : 1);
    if (k > 0.01) {
      const mouth = focus.clone().addScaledVector(way, EXIT.clear);
      const rim = focus.clone().addScaledVector(way, reach);
      kit.arcs.sheet(
        ROWS,
        6,
        (row, v) => xyz(spot(rim, way, (row / (ROWS - 1)) * TAU, reach * EXIT.open).lerp(mouth, v)),
        kit.sides.tone(team, 1.3),
        ARC.slash,
        0.4,
        () => k * 0.45,
        () => 1,
      );
      for (let i = 0; i < EXIT.rays; i++) {
        const out = reach * (0.7 + 0.3 * Math.sin(since * 0.9 + i * 1.7));
        const at = focus.clone().addScaledVector(way, out);
        kit.beams.put(
          xyz(spot(at, way, i * GOLDEN, out * EXIT.open * Math.sqrt((i + 0.5) / EXIT.rays))),
          xyz(mouth),
          0.62,
          kit.sides.tone(team, 2, 0.25),
          SHAFT.bolt,
          k,
          i * 0.27,
        );
      }
    }
    for (const [i, r] of ECHO.radii.entries()) {
      const late = since - i * ECHO.every;
      const u = late / ECHO.life;
      if (u <= 0 || u >= 1) continue;
      this.hoop(s, {
        at: focus.clone().addScaledVector(way, -i * 0.8),
        way,
        r: r * (1 - 0.5 * Math.exp(-late * 0.5)) * (1 + 0.3 * u),
        wide: Math.max(mix(0.75, 0.3, Math.min(1, u * 3)), eye.distanceTo(focus) * ECHO.fine),
        alpha: (1 - u) ** 1.1,
        heat: 0.4 * (1 - u),
      });
    }
  }
}
