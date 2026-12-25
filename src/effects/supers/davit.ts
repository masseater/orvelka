import { Matrix4, Quaternion, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { GLOW } from "#/effects/glows.ts";
import { ASH } from "#/effects/kit.ts";
import { lin, type V } from "#/render/index.ts";
import { groundAt, type SimEvent } from "#/sim/index.ts";
import { gain, xyz } from "#/vec.ts";
import { Cracks } from "./cracks.ts";
import { Props } from "./props.ts";
import { POLISHED, limb, solid } from "./shapes.ts";
import { Showpiece, type Backstage, type Round, type Scene } from "./showpiece.ts";
import { Spouts } from "./spouts.ts";

const UP = new Vector3(0, 1, 0);
const ARMS = 14;
const HAND = 5;
const ARM = { size: 2.7, turned: 6, held: 5, gone: 9 };
const HALO = { back: 5, up: 13, from: 4, gap: 1.1, grown: 9 };
const GIANT = { size: 7.6, low: 7, grown: 7, planted: 14, gone: 12, drawn: 90 };
const MAST = { stages: 3, thick: 1.5, thin: 0.42 };
const PLATES = 13;
const CRATER = { far: 46, wide: 2.3, life: 110, open: 5, sink: 26 };
const CRIMSON: V = lin(0x8e1f2c);
const IRON: V = [0.16, 0.15, 0.16];
const CURL = 1.32;

interface Arm {
  round: Round;
  pose: { at: Vector3; q: Quaternion };
  done: number;
  last: { at: Vector3; dir: Vector3 };
}

interface Plate {
  at: Vector3;
  axis: Vector3;
  yaw: number;
  tilt: number;
  rise: number;
  size: V;
}

const rung = (y: number, wide: number): V[] => [
  [-wide, y, -wide],
  [wide, y, -wide],
  [wide, y, wide],
  [-wide, y, wide],
];
const mast = () => {
  const faces: V[][] = [];
  const ribs = 6;
  for (let i = 0; i < ribs; i++) {
    const [a, b] = [i / ribs, (i + 1) / ribs];
    const rings = [
      rung(a, 0.5),
      rung(a + 0.02, 0.5),
      rung(a + 0.02, 0.4),
      rung(b - 0.02, 0.4),
      rung(b - 0.02, 0.5),
      rung(b, 0.5),
    ];
    for (let k = 1; k < rings.length; k++)
      for (let n = 0; n < 4; n++)
        faces.push([
          rings[k - 1]![n]!,
          rings[k]![n]!,
          rings[k]![(n + 1) % 4]!,
          rings[k - 1]![(n + 1) % 4]!,
        ]);
  }
  return solid(
    faces,
    (x, _y, z) => (Math.max(Math.abs(x), Math.abs(z)) > 0.45 ? CRIMSON : IRON),
    POLISHED,
  );
};
const plate = (top: V) => {
  const rim = [0, 0.9, 2.1, 3.3, 4.2, 5.4].map((a, i): readonly [number, number] => {
    const r = [1, 0.82, 1.08, 0.9, 1.1, 0.86][i]!;
    return [Math.cos(a) * r, -Math.sin(a) * r];
  });
  const at = (h: number, k = 1): V[] => rim.map(([x, z]) => [x * k, h, z * k]);
  const [low, high] = [at(-0.42, 0.8), at(0)];
  return solid(
    [
      high,
      ...rim.map((_, i) => {
        const j = (i + 1) % rim.length;
        return [low[i]!, low[j]!, high[j]!, high[i]!];
      }),
    ],
    (_x, y) => (y > -0.05 ? top : gain(ASH, 0.5)),
  );
};

export class Davit extends Showpiece {
  private readonly props: Props<"arm" | "mast" | "plate">;
  private readonly cracks: Cracks;
  private readonly dust: Spouts;
  private arms: Arm[] = [];
  private plates: Plate[] = [];
  private beat = 0;
  private struckAt = -999;
  private readonly crater = new Vector3();
  private readonly v = new Vector3();
  private readonly side = new Vector3();
  private readonly fore = new Vector3();
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();

  constructor(backstage: Backstage, tag: string) {
    super(backstage, tag);
    const { kit, group, model } = backstage;
    const curl = (a: number): Quaternion =>
      new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), a);
    const fist = limb(model, "craneL", {
      talonL: curl(-CURL),
      barbL: curl(-CURL * 1.2),
      thumbL: curl(CURL * 0.5),
    });
    this.cracks = new Cracks(kit);
    this.dust = new Spouts(kit);
    this.props = new Props(group, {
      arm: [fist, ARMS + 2],
      mast: [mast(), (ARMS + 2) * MAST.stages],
      plate: [plate(kit.dust), PLATES],
    });
  }

  override open(): void {
    this.arms = [];
  }

  override fired(s: Scene, round: Round): void {
    const { last, from, flight } = round;
    const pose = last
      ? { at: from.clone(), q: this.along(flight.dir, new Quaternion()) }
      : this.seated(s, round.n, this.since(s));
    this.arms.push({
      round,
      pose,
      done: 0,
      last: { at: from.clone(), dir: flight.dir.clone() },
    });
    if (last) return;
    const { kit } = this;
    kit.glows.add(GLOW.disc, {
      at: xyz(from),
      normal: xyz(flight.dir),
      size: 5,
      grow: 2,
      color: kit.sides.tone(s.f.team, 1.7, 0.3),
      life: 11,
      spin: 0,
      hold: 0.6,
    });
  }

  override struck(s: Scene, e: SimEvent, r: Round | undefined): void {
    const { kit } = this;
    if (r?.last) return this.slam(s, new Vector3(e.x, e.y, e.z), r.flight.dir);
    const at: V = [e.x, e.y, e.z];
    kit.glows.add(GLOW.ring, {
      at,
      size: 5,
      grow: 1.9,
      color: [3.4, 2.9, 2.2],
      life: 9,
      spin: 0,
      hold: 0.5,
    });
    kit.puffs(at, 5, { stage: s.w.stage, size: 2.2, speed: 0.7, alpha: 0.55, life: 26 });
    kit.quake(...at, 0.9, s.f.slot);
  }

  override spent(s: Scene, r: Round): void {
    const arm = this.arms.find((q) => q.round === r);
    if (arm) arm.done = 1;
    if (r.last && this.beat - this.struckAt > ARMS) this.slam(s, r.flight.now, r.flight.dir);
  }

  private slam(s: Scene, hit: Vector3, dir: Vector3): void {
    const { kit } = this;
    const { stage } = s.w;
    this.struckAt = this.beat;
    const under = groundAt(stage, hit.x, hit.z, hit.y + 4);
    const deep = clamp((hit.y - under - GIANT.low) / Math.max(0.2, -dir.y), 0, 14);
    const at = this.crater.copy(hit).addScaledVector(dir, deep);
    const y = groundAt(stage, at.x, at.z, at.y + 4);
    if (at.y - y > GIANT.size * 2) return;
    const p: V = [at.x, y, at.z];
    this.cracks.add(stage, p, CRATER.far, CRATER.wide, CRATER.life);
    this.plates = Array.from({ length: PLATES }, (_, i): Plate => {
      const a = ((i + kit.r(0.25)) / PLATES) * Math.PI * 2;
      const [c, e] = [Math.cos(a), Math.sin(a)];
      const r = i % 2 ? kit.r(17, 12) : kit.r(27, 20);
      const [x, z] = [at.x + c * r, at.z + e * r];
      const size = kit.r(8.4, 4.8) * (i % 2 ? 1 : 0.8);
      return {
        at: new Vector3(x, groundAt(stage, x, z, y + 4), z),
        axis: new Vector3(e, 0, -c),
        yaw: kit.r(Math.PI),
        tilt: kit.r(1.05, 0.45),
        rise: kit.r(5, 2),
        size: [size, size * kit.r(0.62, 0.4), size * kit.r(1.1, 0.8)],
      };
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + kit.r(0.2);
      const [c, e] = [Math.cos(a), Math.sin(a)];
      this.dust.add(stage, {
        at: [at.x + c * 12, y, at.z + e * 12],
        r: kit.r(3.4, 2.4),
        tall: kit.r(27, 15),
        life: kit.r(46, 34),
        lean: [c * 0.62, e * 0.62],
        body: null,
        spray: kit.dust,
        thick: 2.4,
      });
    }
    kit.skirt(p, 40, { stage, tall: 7, alpha: 0.8, life: 54 });
    kit.debris([p[0], p[1] + 2, p[2]], 34, 2.4, p[1], { paint: gain(kit.dust, 0.8), size: 1.1 });
    kit.glows.add(GLOW.star, {
      at: [p[0], p[1] + 8, p[2]],
      size: 46,
      color: [5.4, 4.4, 3],
      life: 5,
      hold: 0.5,
    });
    kit.marks.add(GLOW.disc, {
      at: [p[0], p[1] + 0.5, p[2]],
      size: 12,
      grow: 7,
      color: kit.sides.tone(s.f.team, 1.8, 0.4),
      alpha: 0.8,
      life: 14,
      spin: 0,
      hold: 0.3,
    });
    kit.lamps.flash([p[0], p[1] + 14, p[2]], [1, 0.8, 0.55], 5200, 14);
    kit.quake(...p, 3.4, s.f.slot);
  }

  override tick(s: Scene): void {
    this.beat++;
    this.cracks.tick();
    this.dust.tick();
    for (const a of this.arms) {
      if (a.done) a.done++;
      const { live, now, off, dir } = a.round.flight;
      if (!live) continue;
      a.last.at.copy(now).add(off);
      a.last.dir.copy(dir);
    }
    this.arms = this.arms.filter(
      ({ done, round }) => done < (round.last ? GIANT.planted + GIANT.gone : ARM.held + ARM.gone),
    );
    if (this.beat - this.struckAt > CRATER.life) this.plates = [];
    if (this.since(s) === HALO.from) {
      const { kit } = this;
      const { x, y, z } = s.actor.at;
      kit.skirt([x, y, z], 24, { stage: s.w.stage, tall: 4, alpha: 0.7, life: 34 });
      kit.quake(x, y, z, 1.2, s.f.slot);
    }
  }

  private along(dir: Vector3, out: Quaternion): Quaternion {
    const { side, fore, v } = this;
    v.copy(dir).negate();
    fore.set(0, 0, 1);
    if (Math.abs(v.z) > 0.9) fore.set(0, 1, 0);
    side.crossVectors(v, fore).normalize();
    fore.crossVectors(side, v);
    return out.setFromRotationMatrix(this.m.makeBasis(side, v, fore));
  }

  private root({ actor }: Scene): Vector3 {
    const { at, yaw } = actor;
    return new Vector3(
      at.x - Math.sin(yaw) * HALO.back,
      at.y + HALO.up,
      at.z - Math.cos(yaw) * HALO.back,
    );
  }

  private seated(s: Scene, n: number, t: number): { at: Vector3; q: Quaternion } {
    const { yaw } = s.actor;
    const [x = 0, y = 0] = s.f.action?.spawns?.[n]?.from ?? [];
    const k = this.grown(n, t);
    const way = new Vector3(Math.cos(yaw) * x, y - HALO.up, -Math.sin(yaw) * x);
    const far = way.length() * (0.25 + 0.75 * k);
    way.normalize();
    const sway = Math.sin(t * 0.16 + n * 1.3) * 0.05;
    way.applyAxisAngle(this.v.set(Math.sin(yaw), 0, Math.cos(yaw)), sway);
    return {
      at: this.root(s).addScaledVector(way, far),
      q: this.along(way, new Quaternion()),
    };
  }

  private grown(n: number, t: number): number {
    const k = clamp((t - HALO.from - n * HALO.gap) / HALO.grown, 0, 1);
    return ease(k) * (1 + 0.22 * Math.sin(k * Math.PI) * (1 - k));
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.props.begin();
    this.cracks.draw(alpha);
    this.dust.draw(alpha, eye);
    this.broken(alpha);
    const now = this.since(s);
    const root = this.root(s);
    const spawns = s.f.action?.spawns;
    if (now >= 0 && spawns)
      for (let n = 0; n < ARMS - 1; n++) {
        if (now >= (spawns[n]?.at ?? 0)) continue;
        const t = now + alpha - 1;
        const { at, q } = this.seated(s, n, t);
        const k = this.grown(n, t);
        if (k > 0.02) this.arm(at, q, ARM.size * (0.4 + 0.6 * k), root);
      }
    for (const a of this.arms) {
      if (a.round.last) this.giant(s, a, alpha);
      else this.reach(a, alpha, root);
    }
    this.props.end();
  }

  private arm(fist: Vector3, q: Quaternion, size: number, root: Vector3 | null, thick = 1): void {
    const back = this.v.set(0, 1, 0).applyQuaternion(q);
    const elbow = fist.clone().addScaledVector(back, size * HAND);
    this.props.put("arm", elbow, q, size);
    if (!root) return;
    const way = root.clone().sub(elbow);
    const long = way.length();
    if (long < 1) return;
    this.q.setFromUnitVectors(UP, way.normalize());
    for (let i = 0; i < MAST.stages; i++) {
      const wide = size * mix(MAST.thin, MAST.thick, (i + 1) / MAST.stages) * thick;
      this.props.put(
        "mast",
        elbow.clone().addScaledVector(way, (long * i) / MAST.stages),
        this.q,
        wide,
        (long / MAST.stages) * 1.04,
        wide,
      );
    }
  }

  private reach({ round, pose, done, last }: Arm, alpha: number, root: Vector3): void {
    const { flight } = round;
    const t = flight.age + alpha - 1;
    const k = ease(clamp(t / ARM.turned, 0, 1));
    const at = done
      ? last.at.clone()
      : this.v.lerpVectors(flight.prev, flight.now, alpha).add(flight.off).clone();
    const q = pose.q.clone().slerp(this.along(last.dir, new Quaternion()), k);
    const gone = done ? ease((done + alpha - 1 - ARM.held) / ARM.gone) : 0;
    const size = ARM.size * (1 - gone);
    if (size < 0.05) return;
    at.lerp(root, gone * 0.8);
    this.arm(at, q, size, root, 0.62 + 0.38 * (1 - k));
  }

  private giant(s: Scene, { round, done, last }: Arm, alpha: number): void {
    const { kit } = this;
    const { flight } = round;
    const { stage } = s.w;
    const q = this.along(last.dir, new Quaternion());
    if (done) {
      const t = done + alpha - 1;
      const at = last.at.clone().lerp(this.crater, ease(t / 3));
      at.addScaledVector(last.dir, -GIANT.drawn * ease((t - GIANT.planted) / GIANT.gone) ** 2);
      return this.arm(at, q, GIANT.size, null);
    }
    const at = new Vector3().lerpVectors(flight.prev, flight.now, alpha).add(flight.off);
    const k = clamp((flight.age + alpha - 1) / GIANT.grown, 0.1, 1);
    this.arm(at, q, GIANT.size * ease(k), null);
    const { foe } = s;
    if (!foe) return;
    const left = clamp(Math.hypot(at.x - foe.x, at.y - foe.y, at.z - foe.z) / 110, 0, 1);
    for (const [far, wide] of [
      [26, 1],
      [16, 0.7],
    ] as const)
      kit.hoop(
        stage,
        [foe.x, groundAt(stage, foe.x, foe.z, foe.y + 4), foe.z],
        9 + far * left,
        wide,
        kit.sides.tone(s.f.team, 2.2, 0.35),
        0.9 * (1 - left * 0.6),
      );
  }

  private broken(alpha: number): void {
    const t = this.beat - this.struckAt + alpha - 1;
    const up = ease(t / CRATER.open);
    const sink = ease((t - CRATER.life + CRATER.sink) / CRATER.sink);
    for (const { at, axis, yaw, tilt, rise, size } of this.plates) {
      this.v.copy(at).y += rise * up - 6 * sink;
      this.q.setFromAxisAngle(axis, tilt * up).multiply(new Quaternion().setFromAxisAngle(UP, yaw));
      this.props.put("plate", this.v, this.q, ...size);
    }
  }

  override clear(): void {
    this.arms = [];
    this.plates = [];
    this.struckAt = -999;
    this.cracks.clear();
    this.dust.clear();
  }
}
