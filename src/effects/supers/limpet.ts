import { Quaternion, Vector3, type BufferGeometry } from "three/webgpu";
import { TAU, clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { SHAFT } from "#/effects/beams.ts";
import { GLOW } from "#/effects/glows.ts";
import { BEHIND, STEAM } from "#/effects/kit.ts";
import { lin, type V } from "#/render/index.ts";
import { groundAt, type Shot, type SimEvent } from "#/sim/index.ts";
import { SYSTEM, type Stage } from "#/tuning/index.ts";
import { gain, xyz } from "#/vec.ts";
import { Cracks } from "./cracks.ts";
import { Props } from "./props.ts";
import { Scraps } from "./scraps.ts";
import { joined, solid } from "./shapes.ts";
import { Showpiece, type Backstage, type Round, type Scene } from "./showpiece.ts";
import { Spouts } from "./spouts.ts";
import { swell } from "./swell.ts";

const UP = new Vector3(0, 1, 0);
const PROFILE: readonly Ring[] = [
  [1, 0],
  [0.9, 0.17],
  [0.68, 0.37],
  [0.42, 0.54],
  [0.35, 0.58],
  [0.14, 0.68],
  [0, 0.7],
];
const BAND = 0.42;
const FEW = [0, 1, 3, 4, 6].map((i) => PROFILE[i]!);
const RIBS = { few: 22, many: 44 };
const APEX = 0.34;
const CREAM: V = lin(0xddd0b2);
const ROSE: V = lin(0xc93c5e);
const PEARL: V = lin(0xc9b8a4);
const GUM: V = lin(0x7d5b52);
const KINDS = {
  clam: [lin(0x72763c), lin(0x4b5029), lin(0x23251b)],
  husk: [lin(0x8b7a55), lin(0x5d4f37), lin(0x2a251d)],
} as const;
type Ring = readonly [r: number, y: number];
type Kind = keyof typeof KINDS;

const MOST = 260;
const COLONY = { feet: 46, path: 176, home: 17, first: 12, start: 13, arrive: 45, past: 1.4 };
const WIDE = { near: 10, far: 27 };
const SIZE = { least: 1.25, most: 3 };
const SPROUT = { pace: 3.2, sway: 0.85 };
const REST = { life: 150, sink: 16 };
const TIDE = { tall: 4.6, close: 14, clear: 9 };
const HOP = { fall: 0.075, reach: 20, toss: 6 };
const COLUMN = {
  dry: { tall: 46, r: 3.4, life: 50 },
  wet: { tall: 25, r: 2.2, life: 34 },
};
const SPARED = { near: 20, from: 11, to: 23, past: 9 };
const MOTHER = { seed: 1.3, size: 17, grown: 34, ring: 18, fall: 3, stay: 46, sink: 22 };
const DOOM = { reach: 66, pace: 3.4 };
const HATCH = { from: 2, till: 15, each: 4, tall: 40, r: 3 };
const FLASH = 5;
const FIRE: V = [6.4, 3.4, 1.2];
const FLARE: V = [6, 5.2, 4];
const MOON: V = [0.86, 0.95, 1];

interface Clam {
  kind: Kind;
  at: Vector3;
  q: Quaternion;
  size: number;
  born: number;
  sink: number;
  up: number;
  rise: number;
  jolt: number;
  kick: number;
}

interface Mother {
  at: Vector3;
  q: Quaternion;
  high: number;
  fall: number;
  born: number;
}

interface Tide {
  from: Vector3;
  way: readonly [x: number, z: number];
  born: number;
  far: number;
  pace: number;
}

const shape = (
  [light, dark, tip]: readonly [V, V, V],
  profile: readonly Ring[],
  ribs: number,
): BufferGeometry => {
  const at = ([r, y]: Ring, j: number): V => {
    const a = (j / ribs) * TAU;
    const rib = r * (1 + (j % 2 ? 0.075 : -0.055) * Math.min(1, r * 1.4));
    return [Math.cos(a) * rib + APEX * y, y, -Math.sin(a) * rib];
  };
  const spokes = Array.from({ length: ribs }, (_, j) => j);
  const wall = (low: Ring, i: number): V[][] =>
    spokes.map((j) => [
      at(low, j),
      at(low, j + 1),
      at(profile[i + 1]!, j + 1),
      at(profile[i + 1]!, j),
    ]);
  const ribbed = (x: number, y: number, z: number): V => {
    const j = Math.floor(((Math.atan2(-z, x - APEX * y) + TAU) / TAU) * ribs) % ribs;
    if (y < 0.12) return j % 2 ? CREAM : tip;
    if (j % 7 === 3 || j % 11 === 6) return CREAM;
    return j % 2 ? light : dark;
  };
  const sole = spokes.flatMap((j): V[][] => {
    const [p, q] = [at(profile[0]!, j), at(profile[0]!, j + 1)];
    const [m, n] = [p, q].map(([x, , z]): V => [x * 0.55, 0.16, z * 0.55]) as [V, V];
    return [
      [q, p, m, n],
      [n, m, [0, 0.22, 0]],
    ];
  });
  return joined([
    ...profile.slice(0, -1).map((low, i) => {
      const paint = low[0] > BAND ? ribbed : () => (low[0] === BAND ? ROSE : tip);
      return solid(wall(low, i), paint);
    }),
    solid(sole, (x, _y, z) => (Math.hypot(x, z) > 0.5 ? PEARL : GUM)),
  ]);
};

export class Limpet extends Showpiece {
  private readonly props: Props<Kind | "mother">;
  private readonly cracks = new Cracks(this.kit);
  private readonly dust = new Spouts(this.kit);
  private readonly scraps = new Scraps<Kind>();
  private clams: Clam[] = [];
  private tide: Tide | null = null;
  private flashes: number[] = [];
  private mother: Mother | null = null;
  private flank = 1;
  private beat = 0;

  constructor(backstage: Backstage, tag: string) {
    super(backstage, tag);
    this.props = new Props(backstage, {
      clam: [shape(KINDS.clam, FEW, RIBS.few), MOST],
      husk: [shape(KINDS.husk, FEW, RIBS.few), MOST],
      mother: [shape(KINDS.clam, PROFILE, RIBS.many), 1],
    });
  }

  override takes(shot: Shot): boolean {
    return (shot.spec.blast ?? 0) >= MOTHER.ring;
  }

  override open(s: Scene): void {
    const { kit } = this;
    const { f, foe, w } = s;
    const { stage } = w;
    this.clams = [];
    this.flashes = [];
    this.mother = null;
    const [dx, dz] = foe ? [foe.x - f.x, foe.z - f.z] : [Math.sin(f.yaw), Math.cos(f.yaw)];
    const flat = Math.hypot(dx, dz) || 1;
    const way = [dx / flat, dz / flat] as const;
    const far = foe ? clamp(flat, 34, 130) : 80;
    const from = new Vector3(f.x, groundAt(stage, f.x, f.z, f.y + 4), f.z);
    const { feet, path, home, first, start, arrive, past } = COLONY;
    const pace = (far - first) / (arrive - start);
    this.tide = { from, way, born: this.beat + start, far: far * past, pace };
    for (let i = 0; i < feet; i++) {
      const a = i * 2.399963;
      const r = 5 + (home - 5) * Math.sqrt((i + 0.5) / feet);
      this.settle(stage, from, Math.cos(a) * r, Math.sin(a) * r, 5 + r * 0.5 + kit.r(2));
    }
    for (let i = 0; i < path; i++) {
      const on = first + ((i + kit.r(1, 0)) / path) ** 0.86 * (far * past - first);
      const half = mix(WIDE.near, WIDE.far, on / (far * past));
      const side = ((i * 0.6180339) % 1) * 2 - 1;
      const born = start + (on - first) / pace + 3 * side * side + kit.r(1.6);
      this.settle(
        stage,
        from,
        way[0] * on + way[1] * side * half,
        way[1] * on - way[0] * side * half,
        born,
      );
    }
  }

  private settle(stage: Stage, from: Vector3, dx: number, dz: number, wait: number): void {
    const { kit } = this;
    const [x, z] = [from.x + dx, from.z + dz];
    const y = groundAt(stage, x, z, from.y + 7);
    const lean = new Quaternion().setFromAxisAngle(
      new Vector3(...kit.around(0)).normalize(),
      kit.r(0.16),
    );
    this.clams.push({
      kind: this.clams.length % 5 < 2 ? "husk" : "clam",
      at: new Vector3(x, y, z),
      q: lean.multiply(new Quaternion().setFromAxisAngle(UP, kit.r(Math.PI))),
      size: mix(SIZE.least, SIZE.most, kit.r(1, 0) ** 1.6),
      born: this.beat + wait,
      sink: this.beat + REST.life + kit.r(20),
      up: 0,
      rise: 0,
      jolt: Infinity,
      kick: 0,
    });
  }

  override fired(s: Scene, r: Round): void {
    if (r.look !== "lob") return;
    const { kit } = this;
    const { f, w, actor } = s;
    const at = xyz(r.from);
    const k = r.last ? 2 : 1;
    this.flashes.push(this.beat);
    kit.glows.add(GLOW.star, {
      at: [at[0], at[1] + 3, at[2]],
      size: 4.5 * k,
      color: FLARE,
      life: 4,
      hold: 0.5,
    });
    for (let i = 0; i < 2 * k; i++) {
      const d = kit.around(0);
      kit.clouds.add({
        at,
        vel: [d[0] * 0.5 * k, kit.r(0.5, 0.2), d[2] * 0.5 * k],
        size: kit.r(3, 2) * k,
        grow: 0.14,
        life: kit.r(40, 26),
        tint: STEAM,
        alpha: 0.55,
        drag: 0.92,
        from: kit.r(9, 4),
        lit: kit.lit(w.stage, ...at),
        rush: 1.4,
        tilt: 3,
      });
    }
    kit.lamps.flash(at, MOON, 900 * k, 6);
    kit.quake(...at, 1.1 * k, f.slot);
    actor.motion.kick("py", -13 * k);
    actor.motion.kick("chestX", 1.8 * k);
  }

  override grounded(s: Scene, { t, x, y, z }: SimEvent, r: Round): boolean {
    if (t !== "blast" || r.look !== "lob") return false;
    const ground: V = [x, groundAt(s.w.stage, x, z, y + 3), z];
    const high = y - ground[1];
    if (r.last) this.doom(s, ground, high);
    else this.burst(s, ground, high);
    return true;
  }

  private burst(s: Scene, ground: V, high: number): void {
    const { kit } = this;
    const { stage } = s.w;
    const at: V = [ground[0], ground[1] + high, ground[2]];
    kit.boom(at, 6, { stage, paint: kit.dust, lumps: 6, soot: 0.6 });
    kit.quake(...at, 1.8, s.f.slot);
    if (high > 14) return;
    const mud = gain(kit.dust, 0.5);
    const wet = kit.wet(ground);
    const { tall, r, life } = wet ? COLUMN.wet : COLUMN.dry;
    const root = this.spared(s, ground);
    const [x, floor, z] = root;
    for (const k of wet ? [1] : [1, 0.7])
      this.dust.add(stage, {
        at: root,
        r: r * k * kit.r(1.15, 0.85),
        tall: tall * k * kit.r(1.15, 0.85),
        life: life * kit.r(1.1, 0.9),
        lean: [kit.r(0.1), kit.r(0.1)],
        dirt: k < 1 ? kit.dust : mud,
        thick: 2.2,
      });
    for (let i = 0; i < 3; i++) {
      const a = kit.r(Math.PI);
      const [c, e] = [Math.cos(a), Math.sin(a)];
      this.dust.add(stage, {
        at: [x + c * 4, floor, z + e * 4],
        r: r * kit.r(0.5, 0.33),
        tall: tall * kit.r(0.5, 0.3),
        life: life * kit.r(0.75, 0.55),
        lean: [c * 0.5, e * 0.5],
        dirt: i ? mud : kit.dust,
        thick: 1.4,
      });
    }
    kit.skirt(ground, 18, { stage, tall: 4, alpha: 0.75, life: 36 });
    this.shove(ground);
  }

  private spared({ f, foe, w }: Scene, at: V): V {
    if (!foe || Math.hypot(foe.x - at[0], foe.z - at[2]) > SPARED.near) return at;
    const { kit } = this;
    const [dx, dz] = [foe.x - f.x, foe.z - f.z];
    const flat = Math.hypot(dx, dz) || 1;
    const off = (this.flank *= -1) * kit.r(SPARED.to, SPARED.from);
    const past = kit.r(SPARED.past, 0);
    const x = foe.x + (dx * past - dz * off) / flat;
    const z = foe.z + (dz * past + dx * off) / flat;
    return [x, groundAt(w.stage, x, z, at[1] + 3), z];
  }

  private shove(at: V): void {
    const { kit } = this;
    const heart = new Vector3(...at);
    this.clams = this.clams.filter((q) => {
      const far = q.at.distanceTo(heart);
      if (this.beat < q.born + 6 || far > HOP.reach) return true;
      if (far > HOP.toss) {
        q.jolt = this.beat + far / 5;
        q.kick = 0.35 + 0.8 * (1 - far / HOP.reach);
        return true;
      }
      this.toss(q, heart, 1);
      return false;
    });
    kit.debris(at, 6, 1.6, at[1], { clod: 1, size: 0.6 });
  }

  private toss(q: Clam, from: Vector3, k: number): void {
    const { kit } = this;
    const out = q.at.clone().sub(from).setY(0).normalize();
    this.scraps.add({
      name: q.kind,
      at: q.at.clone().setY(q.at.y + 1),
      v: out.multiplyScalar(kit.r(0.9, 0.5) * k).setY(kit.r(1.7, 1.1) * k),
      q: q.q.clone(),
      axis: new Vector3(...kit.around()),
      spin: kit.r(0.36, 0.2),
      size: [q.size, q.size, q.size],
      life: 84,
    });
  }

  private doom(s: Scene, [x, floor, z]: V, high: number): void {
    const { kit } = this;
    this.mother = {
      at: new Vector3(x, floor, z),
      q: new Quaternion().setFromAxisAngle(UP, 0.7),
      high,
      fall: MOTHER.fall,
      born: Infinity,
    };
    kit.glows.add(GLOW.star, {
      at: [x, floor + high + 8, z],
      size: 44,
      color: gain(FLARE, 0.4),
      life: 6,
      hold: 0.5,
      front: -2 * BEHIND,
    });
    const [dx, dz] = [x - s.f.x, z - s.f.z];
    const far = 14 / (Math.hypot(dx, dz) || 1);
    kit.lamps.flash([x + dx * far, floor + high + 16, z + dz * far], MOON, 2600, 18);
    this.drop(s);
  }

  private drop(s: Scene): void {
    const { mother } = this;
    if (!mother || mother.born <= this.beat) return;
    mother.high -= mother.fall;
    mother.fall += HOP.fall;
    if (mother.high > 0) return;
    mother.high = mother.fall = 0;
    mother.born = this.beat;
    this.land(s, mother.at);
  }

  private land(s: Scene, heart: Vector3): void {
    const { kit } = this;
    const { stage } = s.w;
    const at = xyz(heart);
    const [x, y, z] = at;
    this.cracks.add(stage, at, 46, 2.4, 130);
    const [hx, hz] = [s.f.x - x, s.f.z - z];
    const flat = Math.hypot(hx, hz) || 1;
    this.dust.crown(stage, at, (i, c, e) => {
      const away = 0.5 - (0.5 * (c * hx + e * hz)) / flat;
      const off = MOTHER.size + 2 + (i % 2) * 6;
      return {
        off: [c * off, e * off],
        r: kit.r(4.2, 2.8),
        tall: kit.r(50, 32) * (i % 2 ? 0.75 : 1) * mix(0.16, 1, away),
        life: kit.r(66, 48),
        lean: [c * 0.34, e * 0.34],
        thick: 2.2,
      };
    });
    kit.skirt(at, 48, { stage, from: MOTHER.size, tall: 5, alpha: 0.8, life: 60 });
    kit.marks.ring({
      at,
      size: 10,
      grow: 5.4,
      color: kit.sides.tone(s.f.team, 2, 0.4),
      alpha: 0.9,
      life: 15,
      hold: 0.35,
    });
    kit.quake(x, y, z, 4.8, s.f.slot);
    this.clams = this.clams.filter((q) => {
      const far = q.at.distanceTo(heart);
      if (far < MOTHER.ring) {
        this.toss(q, heart, 1.35);
        return false;
      }
      const wait = this.beat + far / DOOM.pace;
      q.jolt = wait;
      q.kick = 0.3 + 1.2 * clamp(1 - far / DOOM.reach, 0, 1);
      q.sink = wait + 26 + kit.r(16, 0);
      return true;
    });
  }

  override tick(s: Scene): void {
    this.beat++;
    this.flashes = this.flashes.filter((born) => this.beat - born < FLASH);
    for (const q of this.clams) this.hop(q);
    this.clams = this.clams.filter((q) => this.beat < q.sink + REST.sink);
    if (this.mother && this.beat - this.mother.born > MOTHER.stay + MOTHER.sink) this.mother = null;
    this.drop(s);
    this.sprout(s);
    this.hatch(s);
    this.cracks.tick();
    this.dust.tick();
    this.scraps.tick(s.w.stage);
  }

  private hatch({ w: { stage } }: Scene): void {
    const { kit, mother } = this;
    const t = mother ? this.beat - mother.born : 0;
    if (!mother || t < HATCH.from || t > HATCH.till) return;
    const mouth = this.mouth(mother);
    if (t === HATCH.from)
      this.dust.add(stage, {
        at: xyz(mouth),
        r: HATCH.r,
        tall: HATCH.tall,
        life: 54,
        dirt: kit.dust,
        thick: 2,
      });
    for (let i = 0; i < HATCH.each; i++) {
      const a = kit.r(Math.PI);
      const out = kit.r(0.95, 0.12);
      const size = kit.r(3, 1.5);
      this.scraps.add({
        name: i % 2 ? "husk" : "clam",
        at: mouth.clone(),
        v: new Vector3(Math.cos(a) * out, kit.r(3, 1.5), Math.sin(a) * out),
        q: new Quaternion().setFromAxisAngle(UP, a),
        axis: new Vector3(...kit.around()),
        spin: kit.r(0.32, 0.14),
        size: [size, size, size],
        life: 96,
      });
    }
  }

  private mouth({ at, q }: Mother): Vector3 {
    const [, high] = PROFILE.at(-1)!;
    return new Vector3(APEX * high, high, 0).multiplyScalar(MOTHER.size).applyQuaternion(q).add(at);
  }

  private hop(q: Clam): void {
    if (this.beat >= q.jolt) {
      q.rise = q.kick;
      q.jolt = Infinity;
    }
    if (!q.up && q.rise <= 0) return;
    q.up += q.rise;
    q.rise -= HOP.fall;
    if (q.up <= 0) q.up = q.rise = 0;
  }

  private sprout(s: Scene): void {
    const { kit } = this;
    this.clams.forEach((q, i) => {
      if (i % 2 || Math.ceil(q.born) !== this.beat) return;
      const at = xyz(q.at);
      kit.clouds.add({
        at: [at[0], at[1] + 0.8, at[2]],
        vel: [kit.r(0.2), kit.r(0.22, 0.08), kit.r(0.2)],
        size: q.size * 0.9,
        grow: 0.12,
        life: kit.r(26, 16),
        tint: kit.soil(at),
        alpha: 0.6,
        drag: 0.9,
        from: kit.r(7, 3),
        lit: kit.lit(s.w.stage, ...at),
        rush: 1.4,
        tilt: 2,
      });
    });
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.cracks.draw(alpha);
    this.dust.draw(alpha, eye);
    this.flood(s.w.stage, alpha, eye);
    this.vents(s, alpha);
    this.props.begin();
    for (const q of this.clams) this.clam(q, alpha);
    this.scraps.draw(this.props, alpha, eye);
    for (const r of this.rounds) if (r.last) this.falling(s, r, alpha);
    this.nest(alpha);
    this.props.end();
  }

  private clam(q: Clam, alpha: number): void {
    const t = this.beat + alpha - 1 - q.born;
    if (t <= 0) return;
    const grown = 1 - Math.exp(-t / SPROUT.pace) * Math.cos(t * SPROUT.sway);
    const gone = ease((this.beat + alpha - 1 - q.sink) / REST.sink);
    const k = q.size * grown * (1 - gone);
    if (k <= 0.02) return;
    const up = Math.max(0, q.up + q.rise * (alpha - 1));
    const at = q.at.clone();
    at.y += up - gone * q.size * 0.6;
    this.props.put(q.kind, at, q.q, k);
  }

  private flood(stage: Stage, alpha: number, eye: Vector3): void {
    const { tide } = this;
    if (!tide) return;
    const t = this.beat + alpha - 1 - tide.born;
    const on = COLONY.first + t * tide.pace;
    const left = clamp((tide.far - on) / TIDE.close, 0, 1);
    if (t <= 0 || left <= 0) return;
    const { from, way } = tide;
    const [x, z] = [from.x + way[0] * on, from.z + way[1] * on];
    const past = (eye.x - x) * way[0] + (eye.z - z) * way[1];
    const seen = clamp((Math.abs(past) - TIDE.clear) / TIDE.clear, 0, 1);
    if (seen <= 0) return;
    swell(this.kit, stage, {
      at: { x, y: from.y + 6, z },
      way,
      span: mix(WIDE.near, WIDE.far, on / tide.far) + 4,
      tall: TIDE.tall * seen * ease(t / 6) * Math.min(1, left * 2),
      left,
      seed: 3.3,
    });
  }

  private vents(s: Scene, alpha: number): void {
    for (const born of this.flashes) {
      const t = (this.beat - born + alpha - 1) / FLASH;
      const at = s.actor.point("top");
      const up = at.clone().setY(at.y + 8 * (0.5 + 0.8 * t));
      this.kit.beams.put(
        xyz(at),
        xyz(up),
        1.1 * (1 - 0.7 * t),
        FIRE,
        SHAFT.fire,
        1 - t * t,
        born * 0.37,
      );
    }
  }

  private falling(s: Scene, { flight, from }: Round, alpha: number): void {
    const { kit } = this;
    const { prev, now, off, v, age, id } = flight;
    const { team } = s.f;
    const t = age + alpha - 1;
    const at = new Vector3().lerpVectors(prev, now, alpha).add(off);
    const size = mix(MOTHER.seed, MOTHER.size, ease((t - 5) / MOTHER.grown));
    const turn = new Quaternion()
      .setFromAxisAngle(new Vector3(1, 0, 0), 0.34 * Math.sin(t * 0.13))
      .multiply(new Quaternion().setFromAxisAngle(UP, t * 0.11));
    this.props.put("mother", at, turn, size);
    const [side, fore] = [new Vector3(1, 0, 0), new Vector3(0, 0, 1)].map((e) =>
      xyz(e.applyQuaternion(turn)),
    ) as [V, V];
    kit.loop(xyz(at), side, fore, size * 1.12, 0.2 + size * 0.05, kit.sides.tone(team, 2, 0.2), 1);
    const left = SYSTEM.shot.lobFrames - t;
    const back = v.clone().normalize();
    const crown = at.clone().addScaledVector(back, -size * 0.55);
    kit.beams.put(
      xyz(crown.clone().addScaledVector(back, -Math.min(46, 0.8 * at.distanceTo(from)))),
      xyz(crown),
      size * 0.27,
      kit.sides.tone(team, 1.4, 0.15),
      SHAFT.bolt,
      clamp((left - 4) / 10, 0, 1),
      id * 0.137,
    );
    const [x, z] = [at.x + v.x * left, at.z + v.z * left];
    const near = clamp(1 - left / SYSTEM.shot.lobFrames, 0, 1);
    kit.hoop(
      s.w.stage,
      [x, from.y, z],
      mix(MOTHER.ring * 1.6, MOTHER.ring, near),
      0.35 + 0.4 * near,
      kit.sides.tone(team, 1.7, 0.2),
      0.85 * near,
    );
  }

  private nest(alpha: number): void {
    const { mother } = this;
    if (!mother) return;
    const t = this.beat - mother.born + alpha - 1;
    const squash = t > 0 ? 0.34 * Math.exp(-t / 5) * Math.cos(t * 0.8) : 0;
    const gone = ease((t - MOTHER.stay) / MOTHER.sink);
    const at = mother.at.clone();
    at.y += mother.high - mother.fall * (alpha - 1) - 0.8 - gone * MOTHER.size;
    const wide = MOTHER.size * (1 + squash * 0.6);
    this.props.put("mother", at, mother.q, wide, MOTHER.size * (1 - squash), wide);
  }

  override clear(): void {
    this.clams = [];
    this.flashes = [];
    this.tide = this.mother = null;
    this.scraps.clear();
    this.cracks.clear();
    this.dust.clear();
  }
}
