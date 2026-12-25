import { Quaternion, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { SHAFT } from "#/effects/beams.ts";
import { GLOW } from "#/effects/glows.ts";
import { BEHIND, STEAM } from "#/effects/kit.ts";
import { frameOf } from "#/effects/torrent.ts";
import { ARC } from "#/effects/trails.ts";
import type { V } from "#/render/index.ts";
import { groundAt, type SimEvent } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { Props } from "./props.ts";
import { POLISHED, solid } from "./shapes.ts";
import { Showpiece, type Backstage, type Round, type Scene } from "./showpiece.ts";

const TAU = Math.PI * 2;
const LOOPS = 8;
const FADE = 24;
const PITCH = 17;
const FINE = 0.9;
const MOST = 112;
const MOUTH = 16;
const SPIN = 0.55;
const AUGER = {
  plain: { root: 2.1, grow: 0.62, wide: 1.1, shaft: 2, strands: 2 },
  last: { root: 6, grow: 1.5, wide: 2.6, shaft: 6.4, strands: 3 },
} as const;
const RACK = { from: 0.6, gap: 0.95, r: 2.1, x: -0.38, z: -1.31 };
const INHALE = { from: 3, to: 26, arms: 7, far: 17 };
const STORM = {
  ribbons: 4,
  turns: 1.2,
  wide: 17,
  tight: 7.5,
  close: 9,
  burst: 6,
  tall: 29,
  deep: 7,
  spin: 0.66,
};
const STEEL: V = [0.72, 0.74, 0.78];
const COPPER: V = [0.95, 0.42, 0.16];

interface Bore {
  round: Round;
  path: { p: Vector3; at: number; run: number }[];
  dir: V;
}

interface Storm {
  at: number;
  slot: number;
  now: Vector3;
  was: Vector3;
}

const cable = () => {
  const [round, turns, sides] = [44, 3, 6];
  const spot = (i: number, k: number): V => {
    const [u, v] = [(i / round) * TAU, (k / sides) * TAU];
    const [out, high] = [
      1 + Math.cos(v) * 0.05,
      Math.sin(v) * 0.05 + (i / round - turns / 2) * 0.13,
    ];
    return [Math.cos(u) * out, high, Math.sin(u) * out];
  };
  return solid(
    Array.from({ length: round * turns * sides }, (_, n) => {
      const [i, k] = [Math.floor(n / sides), n % sides];
      return [spot(i, k), spot(i, k + 1), spot(i + 1, k + 1), spot(i + 1, k)];
    }),
    (x, _y, z) => (Math.floor(((Math.atan2(z, x) / TAU + 1) * 24) % 3) ? STEEL : COPPER),
    POLISHED,
  );
};

export class Capstan extends Showpiece {
  private readonly props: Props<"cable">;
  private beat = 0;
  private bores: Bore[] = [];
  private storm: Storm | null = null;
  private readonly q = new Quaternion();
  private readonly t = new Quaternion();
  private readonly up = new Vector3(0, 1, 0);

  constructor(backstage: Backstage, tag: string) {
    super(backstage, tag);
    this.props = new Props(backstage, { cable: [cable(), LOOPS * 3] });
  }

  override fired(s: Scene, round: Round): void {
    const { from, last, flight } = round;
    const dir = xyz(flight.dir);
    this.bores.push({ round, path: [{ p: from, at: this.beat, run: 0 }], dir });
    this.recoil(s, xyz(from), dir, last ? 1 : 0.5);
  }

  private recoil(s: Scene, at: V, way: V, k: number): void {
    const { kit } = this;
    kit.glows.add(GLOW.star, {
      at,
      size: 17 * k,
      color: kit.sides.tone(s.f.team, 4.4, 0.5),
      life: 6,
      hold: 0.5,
      front: 3,
    });
    for (const [size, grow, life] of [
      [3, 2.2, 12],
      [2, 1.1, 18],
    ] as const)
      kit.glows.add(GLOW.disc, {
        at,
        normal: way,
        size: size * k,
        grow: grow * k,
        color: kit.sides.tone(s.f.team, 1.8, 0.3),
        life,
        spin: 0.2,
        hold: 0.6,
      });
    kit.quake(...at, 1.6 * k, s.f.slot);
  }

  override struck(s: Scene, e: SimEvent, r: Round | undefined): void {
    const { kit } = this;
    if (!r?.last || !s.foe) {
      kit.glows.add(GLOW.ring, {
        at: [e.x, e.y, e.z],
        size: 4,
        grow: 1.3,
        color: kit.sides.tone(s.f.team, 1.6, 0.3),
        life: 9,
        spin: 0.3,
        hold: 0.6,
      });
      return;
    }
    const now = new Vector3(s.foe.x, s.foe.y, s.foe.z);
    this.storm = { at: this.beat, slot: e.a, now, was: now.clone() };
  }

  override tick(s: Scene): void {
    this.beat++;
    for (const { round, path } of this.bores) {
      const { live, now, off } = round.flight;
      const last = path.at(-1)!;
      const p = now.clone().add(off);
      if (live) path.push({ p, at: this.beat, run: last.run + p.distanceTo(last.p) });
    }
    this.bores = this.bores.filter((b) => this.beat - b.path.at(-1)!.at < FADE);
    this.swirl(s);
    this.cool(s);
  }

  private cool(s: Scene): void {
    const { kit } = this;
    const now = this.since(s);
    const over = (s.f.action?.spawns?.at(-1)?.at ?? 0) + 4;
    if (now < over || now % 2) return;
    const tip = s.actor.point("gun", [0, 0, -kit.r(9, 1)]);
    kit.clouds.add({
      at: xyz(tip),
      size: kit.r(1.6, 0.9),
      grow: 0.09,
      life: kit.r(40, 26),
      tint: STEAM,
      alpha: 0.4,
      vel: [kit.r(0.06), kit.r(0.26, 0.14), kit.r(0.06)],
      drag: 0.96,
      from: 4,
    });
  }

  private swirl(s: Scene): void {
    const { storm, kit } = this;
    if (!storm) return;
    const { foe, w } = s;
    storm.was.copy(storm.now);
    if (foe?.slot === storm.slot) storm.now.set(foe.x, foe.y, foe.z);
    const t = this.beat - storm.at;
    const { x, y, z } = storm.now;
    const floor = groundAt(w.stage, x, z, y + 4);
    if (t < STORM.close) {
      const a = kit.r(Math.PI);
      const r = this.girth(t) * 0.9;
      kit.sparks([x + Math.cos(a) * r, y + kit.r(20, 0), z + Math.sin(a) * r], 3, 2, {
        color: kit.sides.tone(s.f.team, 4, 0.5),
        way: [-Math.sin(a), 0.2, Math.cos(a)],
        spread: 0.25,
        life: 12,
        size: 0.2,
        stretch: 4,
      });
    }
    if (t === STORM.close) this.snap(s, [x, y + 9.5, z], floor);
    if (t > STORM.close + STORM.burst) this.storm = null;
  }

  private snap(s: Scene, at: V, floor: number): void {
    const { kit } = this;
    const { team, slot } = s.f;
    kit.glows.add(GLOW.star, { at, size: 32, color: [5, 4.6, 4], life: 5, hold: 0.5 });
    kit.glows.add(GLOW.orb, {
      at,
      size: 36,
      color: kit.sides.tone(team, 1.9, 0.3),
      alpha: 0.75,
      life: 10,
      hold: 0.3,
      front: -BEHIND,
    });
    for (const tilt of [0, 0.5, -0.5])
      kit.glows.add(GLOW.disc, {
        at,
        normal: [Math.sin(tilt), Math.cos(tilt), 0.2],
        size: 8,
        grow: 3.6,
        color: kit.sides.tone(team, 1.7, 0.35),
        life: 13,
        spin: 0.3,
        hold: 0.5,
      });
    kit.sparks(at, 46, 4, {
      color: kit.sides.tone(team, 5, 0.55),
      size: 0.26,
      life: 26,
      stretch: 3.4,
      floor,
    });
    if (at[1] - floor < 34)
      kit.skirt([at[0], floor, at[2]], 32, {
        stage: s.w.stage,
        tall: 6,
        alpha: 0.8,
        life: 44,
      });
    kit.lamps.flash([at[0], at[1] + 6, at[2]], kit.sides.rgb(team), 3600, 12);
    kit.quake(...at, 2.2, slot);
  }

  private girth(t: number): number {
    if (t > STORM.close) return STORM.tight + (t - STORM.close) * 4.6;
    return mix(STORM.wide, STORM.tight, ease(t / STORM.close));
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.props.begin();
    this.rack(s, alpha);
    this.inhale(s, alpha);
    for (const b of this.bores) this.bore(s, b, alpha);
    if (this.storm) this.rage(s, this.storm, alpha, eye);
    this.props.end();
  }

  private rack(s: Scene, alpha: number): void {
    const now = this.since(s);
    const spawns = s.f.action?.spawns;
    if (now < 0 || !spawns) return;
    const t = now + alpha - 1;
    const axis = s.actor.point("@gun", [0, -1, 0]).sub(s.actor.point("@gun")).normalize();
    for (let n = 0; n < LOOPS; n++) {
      const at = spawns[n]?.at ?? 0;
      if (now >= at) continue;
      const k = ease((t - 4 - n * 2) / 7);
      if (k <= 0) continue;
      const along = RACK.from + (LOOPS - 1 - n) * RACK.gap;
      const spot = s.actor.point("@gun", [RACK.x, -along, RACK.z]);
      this.q
        .setFromUnitVectors(this.up, axis)
        .multiply(this.t.setFromAxisAngle(this.up, t * 0.35 + n));
      this.props.put("cable", spot, this.q, mix(7, RACK.r, k));
    }
  }

  private inhale(s: Scene, alpha: number): void {
    const t = this.since(s) + alpha - 1;
    if (t < INHALE.from || t > INHALE.to) return;
    const { kit } = this;
    const hub = s.actor.point("@gun", [RACK.x, -3, RACK.z]);
    const k = (t - INHALE.from) / (INHALE.to - INHALE.from);
    const shown = Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.7;
    for (let n = 0; n < INHALE.arms; n++) {
      const turn = (n / INHALE.arms) * TAU - t * 0.3;
      const pts = Array.from({ length: 26 }, (_, i) => {
        const u = i / 25;
        const r = INHALE.far * (1 - k * 0.55) * (1 - u) ** 1.4 + 1.4;
        const a = turn + u * 4.4;
        return {
          x: hub.x + Math.cos(a) * r,
          y: hub.y * u + (s.actor.at.y + 1) * (1 - u) + Math.sin(a * 2 + n) * (1 - u) * 1.4,
          z: hub.z + Math.sin(a) * r,
        };
      });
      kit.trails.add(
        pts,
        (u) => 0.34 * (1 - u) + 0.14,
        kit.sides.tone(s.f.team, 1.5, 0.3),
        (u) => shown * Math.sin(u * Math.PI) ** 0.6 * 0.8,
      );
    }
  }

  private spot(
    { path }: Bore,
    by: "at" | "run",
    to: number,
  ): { p: Vector3; at: number; run: number } {
    const i = path.findIndex((q) => q[by] >= to);
    if (i < 0) return path.at(-1)!;
    const [a, b] = [path[i - 1], path[i]!];
    if (!a) return b;
    const k = (to - a[by]) / (b[by] - a[by] || 1);
    return {
      p: new Vector3().lerpVectors(a.p, b.p, k),
      at: mix(a.at, b.at, k),
      run: mix(a.run, b.run, k),
    };
  }

  private bore(s: Scene, b: Bore, alpha: number): void {
    const { kit } = this;
    const { team } = s.f;
    const { round, dir } = b;
    const now = this.beat + alpha - 1;
    const { root, grow, wide, shaft, strands } = round.last ? AUGER.last : AUGER.plain;
    const head = this.spot(b, "at", now);
    const tail = this.spot(b, "at", now - FADE);
    const n = Math.min(MOST, Math.ceil((head.run - tail.run) * FINE) + 1);
    const [side, up] = frameOf(dir);
    const flying = round.flight.live;
    if (flying) {
      const [tip, back] = [head.p, this.spot(b, "at", now - 3.4).p];
      kit.beams.put(
        xyz(back),
        [tip.x + dir[0] * 2, tip.y + dir[1] * 2, tip.z + dir[2] * 2],
        shaft,
        kit.sides.tone(team, 1.2),
        SHAFT.bolt,
        1,
        round.flight.id * 0.137,
      );
      this.q
        .setFromUnitVectors(this.up, new Vector3(...dir))
        .multiply(this.t.setFromAxisAngle(this.up, now * 0.8));
      const far = Math.min(1, round.flight.age / 6);
      for (const k of [0, 0.7])
        this.props.put("cable", this.spot(b, "at", now - k).p, this.q, mix(2, root * 1.5, far) + k);
    }
    if (n < 3) return;
    const rows = Array.from({ length: n }, (_, i) => {
      const { p, at, run } = this.spot(b, "run", mix(tail.run, head.run, i / (n - 1)));
      const age = Math.max(0, now - at);
      const k = Math.max(0, 1 - age / FADE) * clamp(run / MOUTH, 0, 1);
      return { p, run, r: root + grow * age ** 0.86, k };
    });
    const seen = (u: number): number => rows[Math.round(u * (n - 1))]!.k;
    for (let m = 0; m < strands; m++) {
      const turn = (m / strands) * TAU;
      const at = (i: number, out: number): V => {
        const [q, next, k] = [rows[Math.floor(i)]!, rows[Math.ceil(i)]!, i % 1];
        const a = turn + (mix(q.run, next.run, k) / PITCH) * TAU - now * SPIN;
        const r = mix(q.r, next.r, k) * out;
        const [c, e] = [Math.cos(a) * r, Math.sin(a) * r];
        return [
          mix(q.p.x, next.p.x, k) + side[0] * c + up[0] * e,
          mix(q.p.y, next.p.y, k) + side[1] * c + up[1] * e,
          mix(q.p.z, next.p.z, k) + side[2] * c + up[2] * e,
        ];
      };
      kit.arcs.sheet(
        n,
        4,
        (i, v) => at(i, 0.45 + 0.55 * v),
        kit.sides.tone(team, 1.25, 0.12),
        ARC.slash,
        m * 0.31 + round.flight.id * 0.07,
        (u) => 0.85 * seen(u),
        (i) => rows[i]!.k,
      );
      kit.trails.add(
        Array.from({ length: n * 2 - 1 }, (_, i) => {
          const [x, y, z] = at(i / 2, 1);
          return { x, y, z };
        }),
        () => wide * 0.34,
        kit.sides.tone(team, 2.2, 0.55),
        (u) => 0.8 * seen(u) ** 1.4,
      );
    }
  }

  private rage(s: Scene, { at, now, was }: Storm, alpha: number, eye: Vector3): void {
    const { kit } = this;
    const t = this.beat - at + alpha - 1;
    const r = this.girth(t);
    const fade = clamp(1 - (t - STORM.close) / STORM.burst, 0, 1) * clamp(t / 1.5, 0, 1);
    const [x, y, z] = xyz(new Vector3().lerpVectors(was, now, alpha));
    const swell = (u: number): number => Math.sin(u * Math.PI);
    const away = Math.atan2(z - eye.z, x - eye.x);
    const crest = kit.sides.tone(s.f.team, 1.5, 0.45);
    kit.arcs.sheet(
      40,
      6,
      (i, v) => {
        const a = away + ((i / 39) * 2 - 1) * 1.5;
        const out = r * (0.9 + 0.42 * v * v);
        const high = STORM.tall * (0.86 + 0.14 * Math.sin(a * 3 + t * STORM.spin));
        return [x + Math.cos(a) * out, y - 3 + high * v, z + Math.sin(a) * out];
      },
      crest,
      ARC.surf,
      at * 0.13 + t * 0.045,
      () => fade,
    );
    for (let n = 0; n < STORM.ribbons; n++) {
      const turn = (n / STORM.ribbons) * TAU - t * STORM.spin;
      const round = (u: number): number => turn - u * TAU * STORM.turns;
      const spot = (u: number, v: number): V => {
        const a = round(u);
        const out = r * (0.84 + 0.46 * u * u + 0.12 * v + 0.07 * Math.sin(a * 2 + n * 1.7));
        const wide = STORM.deep * swell(u) ** 0.6;
        return [
          x + Math.cos(a) * out,
          y - 3 + (STORM.tall - STORM.deep) * u + wide * v,
          z + Math.sin(a) * out,
        ];
      };
      kit.arcs.sheet(
        46,
        4,
        (i, v) => spot(i / 45, v),
        crest,
        ARC.surf,
        n * 0.37 + t * 0.03,
        (u) => fade * (0.1 + 0.9 * Math.abs(Math.cos(round(u) - away)) ** 0.8),
      );
      kit.trails.add(
        Array.from({ length: 46 }, (_, i) => {
          const [px, py, pz] = spot(i / 45, 0.92);
          return { x: px, y: py, z: pz };
        }),
        (u) => 0.34 * swell(u) + 0.05,
        kit.sides.tone(s.f.team, 2.2, 0.35),
        (u) => fade * 0.9 * swell(u) ** 0.8,
      );
    }
    kit.hoop(
      s.w.stage,
      [x, groundAt(s.w.stage, x, z, y + 4), z],
      r * 1.25,
      0.8,
      kit.sides.tone(s.f.team, 1.5, 0.25),
      fade * 0.8,
    );
  }

  override clear(): void {
    this.bores = [];
    this.storm = null;
  }
}
