import { Vector3 } from "three/webgpu";
import { TAU, clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { billow, type Curl } from "#/effects/billow.ts";
import { GLOW } from "#/effects/glows.ts";
import { BEHIND, STEAM } from "#/effects/kit.ts";
import { ARC } from "#/effects/trails.ts";
import { hidden, lin, type V } from "#/render/index.ts";
import { groundAt, radiusOf, type SimEvent } from "#/sim/index.ts";
import type { ShotSpec, Stage } from "#/tuning/index.ts";
import { gain, xyz } from "#/vec.ts";
import { Cracks } from "./cracks.ts";
import { Props, poised } from "./props.ts";
import { Ripples } from "./ripples.ts";
import { POLISHED, box, joined, solid, turned } from "./shapes.ts";
import { Showpiece, type Backstage, type Round, type Scene } from "./showpiece.ts";
import { Spouts } from "./spouts.ts";

const UP = new Vector3(0, 1, 0);
const LENSES = 9;
const BARREL: V = [-0.14, 0.31, 0.94];
const AIMED = 0.55;
const PETALS = 8;
const BELL = { throat: 1.35, mouth: 4.7, long: 5.6, thick: 0.2, across: 4, lap: 0.09 };
const TURN = { bud: -0.5, open: 0.06, out: 3, bloom: 8, stow: 118, gone: 16 };
const SPRING = { pull: 0.16, drag: 0.74, shot: 0.12, giant: 0.5 };
const BREATH = [
  { from: 5, to: 31 },
  { from: 77, to: 91 },
] as const;
const DRAW = { lines: 22, wide: 19, deep: 15, pace: 0.055, long: 0.42, twist: 2.1 };
const RING = { swell: 1.14, deep: 0.5, trail: 5, giant: 1.35 };
const FURROW = { life: 24, most: 26 };
const CURL: Curl = {
  ahead: [0.2, 0.75, 1.3],
  up: [0.6, 1.2, 1.05],
  sink: 0.5,
  shade: (v) => 0.5 + 0.9 * Math.min(1, v * 1.4),
};
const PLATE: V = lin(0x64798a);
const COAL: V = lin(0x262d33);
const AMBER: V = lin(0xe5a71a);
const LAMP: V = [4.2, 1.9, 0.5];
const FROST: V = [2.6, 2.5, 2.35];
const FLARE = [
  { u: 0, within: COAL, without: PLATE },
  { u: 0.24, within: COAL, without: PLATE },
  { u: 0.46, within: AMBER, without: PLATE },
  { u: 0.5, within: COAL, without: PLATE },
  { u: 0.64, within: COAL, without: COAL },
  { u: 0.72, within: AMBER, without: PLATE },
  { u: 0.755, within: COAL, without: PLATE },
  { u: 0.86, within: COAL, without: PLATE },
  { u: 0.95, within: AMBER, without: AMBER },
  { u: 1, within: AMBER, without: AMBER },
];

interface Mouth {
  at: Vector3;
  axis: Vector3;
}

const flare = (u: number): number => (BELL.mouth - BELL.throat) * (0.1 * u + 0.9 * u ** 2.7);

const wide = (spec: ShotSpec, age: number, giant: boolean): number =>
  radiusOf({ spec, age }) * (giant ? RING.giant : RING.swell);

const petal = () => {
  const half = Math.PI / PETALS + 0.02;
  const last = FLARE.length - 1;
  const at = (i: number, j: number, out: number): V => {
    const u = FLARE[i]!.u;
    const a = (j / BELL.across - 0.5) * 2 * half;
    const r = BELL.throat + flare(u) + out * BELL.thick;
    return [Math.sin(a) * r, u * BELL.long - out * BELL.thick * u, Math.cos(a) * r - BELL.throat];
  };
  const skin = (i: number, out: number): V[][] =>
    Array.from({ length: BELL.across }, (_, j) => {
      const face = [at(i, j, out), at(i, j + 1, out), at(i + 1, j + 1, out), at(i + 1, j, out)];
      return out ? face : face.reverse();
    });
  const edge = (p: (out: number) => V, q: (out: number) => V): V[] => [p(0), q(0), q(1), p(1)];
  const rim = [
    ...Array.from({ length: BELL.across }, (_, j) =>
      edge(
        (o) => at(last, j, o),
        (o) => at(last, j + 1, o),
      ),
    ),
    ...Array.from({ length: last }, (_, i) => [
      edge(
        (o) => at(i + 1, BELL.across, o),
        (o) => at(i, BELL.across, o),
      ),
      edge(
        (o) => at(i, 0, o),
        (o) => at(i + 1, 0, o),
      ),
    ]).flat(),
  ];
  const spine = Array.from({ length: last - 1 }, (_, i) => {
    const [p, q] = [at(i, BELL.across / 2, 1), at(i + 1, BELL.across / 2, 1)];
    const lift = 0.36 * (1 - FLARE[i]!.u);
    const [l, r] = [-0.24, 0.24];
    return [
      [
        [l, p[1], p[2] + lift],
        [r, p[1], p[2] + lift],
        [r, q[1], q[2] + lift],
        [l, q[1], q[2] + lift],
      ],
      [
        [r, p[1], p[2] - 0.1],
        [r, q[1], q[2] - 0.1],
        [r, q[1], q[2] + lift],
        [r, p[1], p[2] + lift],
      ],
      [
        [l, q[1], q[2] - 0.1],
        [l, p[1], p[2] - 0.1],
        [l, p[1], p[2] + lift],
        [l, q[1], q[2] + lift],
      ],
    ] as V[][];
  }).flat();
  return joined([
    ...FLARE.slice(0, last).flatMap(({ within, without }, i) => [
      solid(skin(i, 0), () => within, [0.32, 0.5, within === AMBER ? 0.35 : 0, 0.5]),
      solid(skin(i, 1), () => without, [0.36, 0.25, 0, 0.5]),
    ]),
    solid(rim, () => AMBER),
    solid(spine, () => COAL, POLISHED),
  ]);
};

const shapes = () =>
  ({
    petal: [petal(), PETALS],
    neck: [
      joined([
        solid(
          turned(
            [
              [0, -1.5],
              [1.15, -1.5],
              [1.5, -0.7],
              [1.5, 0.1],
              [1.72, 0.1],
              [1.72, 0.55],
              [1.3, 0.55],
              [1.1, 0.1],
              [0, 0.1],
            ],
            16,
          ),
          (_x, y) => (y > 0.05 && y < 0.6 ? AMBER : COAL),
          POLISHED,
        ),
        ...[0, 1, 2, 3].map((n) => {
          const [c, e] = [Math.cos((n * Math.PI) / 2), Math.sin((n * Math.PI) / 2)];
          return solid(
            box([-0.3, -1.3, -0.3], [0.3, 0.4, 0.3]).map((face) =>
              face.map(([x, y, z]): V => [x + c * 1.6, y, z + e * 1.6]),
            ),
            () => PLATE,
          );
        }),
      ]),
      1,
    ],
    plug: [
      joined([
        solid(
          turned(
            [
              [0.86, 0],
              [0.86, 0.5],
              [0.74, 1.4],
              [0.42, 2.3],
              [0, 2.7],
            ],
            14,
          ),
          () => COAL,
          POLISHED,
        ),
        solid(
          turned(
            [
              [0.9, 0.55],
              [0.9, 0.95],
            ],
            14,
          ),
          () => LAMP,
          [0.3, 0, 1, 0.5],
        ),
      ]),
      1,
    ],
  }) as const;

export class Foghorn extends Showpiece {
  private readonly props: Props<"petal" | "neck" | "plug">;
  private readonly ripples = new Ripples(LENSES);
  private readonly cracks = new Cracks(this.kit);
  private readonly dust = new Spouts(this.kit);
  private run = -1;
  private beat = 0;
  private sway = 0;
  private push = 0;
  private was = 0;
  private doomed = -999;

  constructor(backstage: Backstage, tag: string) {
    super(backstage, tag);
    const { group, mirror } = backstage;
    this.props = new Props(group, shapes());
    group.add(this.ripples.mesh);
    mirror.asides.push(hidden(this.ripples.mesh));
  }

  private mouth({ actor, f, foe }: Scene): Mouth {
    const at = actor.point("bugle");
    const axis = actor.point("bugle", BARREL).sub(at).normalize();
    const aim = foe
      ? new Vector3(foe.x, foe.y + 9.5, foe.z).sub(at).normalize()
      : new Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw));
    return { at, axis: axis.lerp(aim, AIMED).normalize() };
  }

  override open(): void {
    this.run = 0;
    this.sway = TURN.bud;
    this.push = this.was = 0;
  }

  override fired(s: Scene, r: Round): void {
    this.push += r.last ? SPRING.giant : SPRING.shot;
    this.blare(s, r);
  }

  private blare(s: Scene, r: Round): void {
    const { kit, ripples } = this;
    const { f, w, actor } = s;
    const { at, axis } = this.mouth(s);
    const dir = r.flight.dir.clone();
    const lip = at.clone().addScaledVector(axis, BELL.long);
    const k = r.last ? 1 : 0.42;
    ripples.add({
      at: lip,
      way: r.flight.v.clone(),
      dir,
      r: r.last ? [5, 74] : [3.4, 40],
      wide: r.last ? [2.4, 9] : [1.2, 4.4],
      force: r.last ? 1.5 : 1,
      life: r.last ? 26 : 15,
    });
    kit.glows.add(GLOW.star, {
      at: xyz(lip),
      size: 40 * k,
      color: [5, 4.2, 3],
      life: r.last ? 6 : 4,
      hold: 0.5,
      front: -BEHIND,
    });
    kit.glows.add(GLOW.disc, {
      at: xyz(lip),
      normal: xyz(axis),
      size: 8 * k,
      grow: 5 * k,
      color: FROST,
      alpha: 0.6,
      life: 10,
      spin: 0,
      hold: 0.3,
    });
    kit.skirt([f.x, f.y, f.z], r.last ? 44 : 20, {
      stage: w.stage,
      from: 5,
      tall: r.last ? 6.5 : 2.6,
      alpha: 0.7,
      life: r.last ? 56 : 26,
    });
    kit.lamps.flash(xyz(lip), [1, 0.86, 0.62], r.last ? 8000 : 2400, r.last ? 18 : 7);
    kit.quake(...xyz(at), r.last ? 4.2 : 1.7, f.slot);
    actor.motion.kick("pz", r.last ? -46 : -10);
    actor.motion.kick("chestX", r.last ? -9 : -2.2);
    if (r.last) this.uproar(s, lip, axis, r.flight);
  }

  private uproar(s: Scene, lip: Vector3, axis: Vector3, { dir, v }: Round["flight"]): void {
    const { kit, ripples } = this;
    const { stage } = s.w;
    const { f } = s;
    for (const [delay, r, force] of [
      [2, 52, 1.2],
      [5, 34, 1],
    ] as const)
      ripples.add({
        at: lip,
        way: v.clone(),
        dir: dir.clone(),
        r: [4, r],
        wide: [2, 6],
        force,
        life: 24,
        delay,
      });
    const [side, up] = this.frame(axis);
    for (let i = 0; i < 22; i++) {
      const a = ((i + kit.r(0.4)) / 22) * TAU;
      const e = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
      const [out, go] = [kit.r(2.6, 1.6), kit.r(3.4, 2)];
      kit.clouds.add({
        at: xyz(lip.clone().addScaledVector(e, BELL.mouth)),
        vel: [e.x * out + axis.x * go, e.y * out + axis.y * go, e.z * out + axis.z * go],
        size: kit.r(4.6, 3),
        grow: 0.3,
        life: kit.r(40, 26),
        tint: STEAM,
        alpha: 0.5,
        drag: 0.9,
        from: kit.r(9, 4),
        lit: kit.lit(stage, ...xyz(lip)),
        rush: 1.4,
        tilt: 3,
      });
    }
    ripples.add({
      at: new Vector3(f.x, f.y + 0.6, f.z),
      way: new Vector3(),
      dir: UP.clone(),
      r: [6, 62],
      wide: [2, 4],
      force: 1.1,
      life: 20,
    });
    this.cracks.add(stage, [f.x, f.y, f.z], 30, 1.6, 110);
  }

  private frame(dir: Vector3): [side: Vector3, up: Vector3] {
    const side = new Vector3().crossVectors(UP, dir).normalize();
    return [side, new Vector3().crossVectors(dir, side)];
  }

  override struck(s: Scene, e: SimEvent, r: Round | undefined): void {
    if (!r) return;
    const { kit, ripples } = this;
    const at = new Vector3(e.x, e.y, e.z);
    const { dir } = r.flight;
    if (r.last) return this.doom(s, at, r);
    ripples.add({
      at,
      way: dir.clone().multiplyScalar(0.8),
      dir: dir.clone(),
      r: [3, 17],
      wide: [1, 2.6],
      force: 0.9,
      life: 11,
    });
    kit.glows.add(GLOW.star, { at: xyz(at), size: 17, color: [4, 3.6, 3], life: 4, hold: 0.5 });
    for (let i = 0; i < 5; i++) {
      const d = kit.around(0.8);
      kit.clouds.add({
        at: [at.x + d[0] * 3, at.y + d[1] * 4, at.z + d[2] * 3],
        vel: [dir.x * 2 + d[0] * 0.7, d[1] * 0.7, dir.z * 2 + d[2] * 0.7],
        size: kit.r(3, 2),
        grow: 0.14,
        life: kit.r(24, 15),
        tint: STEAM,
        alpha: 0.42,
        drag: 0.9,
        from: kit.r(9, 4),
        rush: 1.4,
        tilt: 3,
      });
    }
  }

  private doom(s: Scene, at: Vector3, r: Round): void {
    if (this.beat - this.doomed < 6) return;
    this.doomed = this.beat;
    const { kit, ripples } = this;
    const { stage } = s.w;
    const { dir } = r.flight;
    ripples.add({
      at,
      way: new Vector3(),
      dir: dir.clone(),
      r: [4, 58],
      wide: [2.4, 7],
      force: 1.5,
      life: 22,
    });
    kit.glows.add(GLOW.star, { at: xyz(at), size: 62, color: [5, 4.2, 3], life: 6, hold: 0.5 });
    kit.glows.add(GLOW.disc, {
      at: xyz(at),
      normal: xyz(dir),
      size: 12,
      grow: 9,
      color: kit.sides.tone(s.f.team, 2, 0.4),
      life: 15,
      spin: 0,
      hold: 0.4,
    });
    kit.lamps.flash([at.x, at.y + 10, at.z], [1, 0.86, 0.62], 3600, 16);
    kit.quake(...xyz(at), 4.4, s.f.slot);
    const floor = groundAt(stage, at.x, at.z, at.y + 4);
    if (at.y - floor > 26) return;
    const ground: V = [at.x, floor, at.z];
    this.cracks.add(stage, ground, 40, 2.1, 110);
    this.dust.crown(stage, ground, (i, c, e) => ({
      off: [c * (14 + (i % 2) * 7) + dir.x * 8, e * (14 + (i % 2) * 7) + dir.z * 8],
      r: kit.r(3.6, 2.4),
      tall: kit.r(24, 11),
      life: kit.r(50, 36),
      lean: [c * 0.5 + dir.x * 0.7, e * 0.5 + dir.z * 0.7],
      thick: 1.6,
    }));
    kit.skirt(ground, 42, { stage, tall: 6, alpha: 0.8, life: 56 });
  }

  override tick(s: Scene): void {
    this.beat++;
    this.cracks.tick();
    this.dust.tick();
    this.ripples.tick();
    const now = this.since(s);
    if (now >= 0) this.run = now;
    else if (this.run >= 0) this.run = Math.max(this.run, TURN.stow) + 1;
    if (now < 0 && this.run > TURN.stow + TURN.gone) this.run = -1;
    this.was = this.sway;
    if (this.run >= 0) {
      const goal = this.run < TURN.bloom || this.run > TURN.stow ? TURN.bud : TURN.open;
      this.push = (this.push + (goal - this.sway) * SPRING.pull) * SPRING.drag;
      this.sway += this.push;
    }
    const breath = now < 0 ? undefined : BREATH.find((q) => now >= q.from && now < q.to);
    if (breath) this.inhale(s, now - breath.from, breath.to - now);
    if (this.run > 94 && this.run < 124 && this.run % 2 === 0) this.vent(s);
    for (const r of this.rounds) this.tear(s, r);
  }

  private inhale(s: Scene, since: number, left: number): void {
    const { kit, ripples } = this;
    const { stage } = s.w;
    const { at, axis } = this.mouth(s);
    const lip = at.clone().addScaledVector(axis, BELL.long * 0.6);
    const [side, up] = this.frame(axis);
    if (since % 7 === 1 && left > 8)
      ripples.add({
        at: lip.clone().addScaledVector(axis, 17),
        way: axis.clone().multiplyScalar(-17 / 12),
        dir: axis.clone(),
        r: [13, 1.6],
        wide: [1.8, 0.6],
        force: 0.7,
        life: 12,
      });
    for (let i = 0; i < 2; i++) {
      const a = kit.r(0.3, -Math.PI - 0.3);
      const wide = kit.r(21, 12);
      const from = lip
        .clone()
        .addScaledVector(axis, kit.r(7, -5))
        .addScaledVector(side, Math.cos(a) * wide)
        .addScaledVector(up, Math.sin(a) * wide);
      const low = groundAt(stage, from.x, from.z, from.y + 4) + 1;
      from.y = Math.max(from.y, low);
      const life = Math.min(left + 3, Math.round(kit.r(15, 10)));
      const go = lip.clone().addScaledVector(axis, 3).sub(from).divideScalar(life);
      const size = kit.r(3.2, 1.9);
      kit.clouds.add({
        at: xyz(from),
        vel: xyz(go),
        size,
        grow: (-1.7 * size) / life,
        life: life + 2,
        tint: from.y < low + 1 ? kit.soil(xyz(from)) : STEAM,
        alpha: 0.95,
        drag: 1,
        from: kit.r(10, 4),
        lit: kit.lit(stage, ...xyz(from)),
        tilt: 3,
      });
    }
    kit.glows.add(GLOW.orb, {
      at: xyz(at.clone().addScaledVector(axis, 2.4)),
      size: 3 + 5 / (1 + left * 0.3),
      color: gain(LAMP, 0.7),
      life: 3,
      alpha: 0.6,
    });
  }

  private vent(s: Scene): void {
    const { kit } = this;
    const { at, axis } = this.mouth(s);
    const [side, up] = this.frame(axis);
    const a = kit.r(Math.PI);
    const e = side.multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
    const from = at.addScaledVector(axis, BELL.long).addScaledVector(e, BELL.mouth * 0.8);
    kit.clouds.add({
      at: xyz(from),
      vel: [e.x * 0.12, kit.r(0.3, 0.14), e.z * 0.12],
      size: 1.5,
      grow: 0.1,
      life: kit.r(50, 32),
      tint: STEAM,
      alpha: 0.4,
      drag: 0.97,
      from: 6,
      rush: 1.2,
      tilt: 3,
    });
  }

  private tear(s: Scene, { flight, last: giant }: Round): void {
    const { kit } = this;
    const { stage } = s.w;
    const { now, off, dir, age } = flight;
    if (age > FURROW.life || (!giant && age % 2)) return;
    const at = now.clone().add(off);
    const low = groundAt(stage, at.x, at.z, at.y);
    if (at.y - low > FURROW.most) return;
    const [side, up] = this.frame(dir);
    const far = wide(flight.spec, age, giant) * (giant ? 2.2 : 1.7);
    for (let i = 0; i < (giant ? 5 : 0); i++) {
      const a = kit.r(Math.PI);
      const e = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
      const from = at.clone().addScaledVector(e, far);
      if (from.y < groundAt(stage, from.x, from.z, at.y) + 1) continue;
      kit.clouds.add({
        at: xyz(from),
        vel: [e.x * 0.5 + dir.x * 2.2, e.y * 0.5, e.z * 0.5 + dir.z * 2.2],
        size: kit.r(5, 3),
        grow: 0.18,
        life: kit.r(20, 12),
        tint: STEAM,
        alpha: 0.4,
        drag: 0.86,
        from: kit.r(9, 4),
        lit: kit.lit(stage, ...xyz(from)),
        rush: 1.5,
        tilt: 3,
      });
    }
    for (const q of giant ? [-1, 1] : [kit.r(1)]) {
      const out = q * far * (giant ? kit.r(1.3, 0.8) : 0.9);
      const [x, z] = [at.x + dir.z * out, at.z - dir.x * out];
      const spot: V = [x, groundAt(stage, x, z, at.y), z];
      if (giant && age % 3 === 0)
        this.dust.add(stage, {
          at: spot,
          r: kit.r(3.2, 2),
          tall: kit.r(26, 13),
          life: kit.r(44, 30),
          lean: [dir.x * 0.7 + dir.z * q * 0.4, dir.z * 0.7 - dir.x * q * 0.4],
          dirt: kit.dust,
          thick: 1.8,
        });
      kit.puffs(spot, 2, { stage, size: giant ? 3 : 1.8, speed: 0.6, alpha: 0.55, life: 30 });
    }
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.ripples.draw(alpha);
    this.dust.draw(alpha, eye);
    this.cracks.draw(alpha);
    for (const r of this.rounds) {
      this.ring(s, r, alpha);
      this.furrow(s.w.stage, r, alpha);
    }
    const now = this.since(s) + alpha - 1;
    const breath = BREATH.find((q) => now > q.from && now < q.to + 2);
    if (breath) this.gulp(s, now - breath.from, breath.to + 2 - now);
    this.props.begin();
    if (this.run >= 0) this.bell(s, this.run + alpha - 1, mix(this.was, this.sway, alpha));
    this.props.end();
  }

  private gulp(s: Scene, t: number, left: number): void {
    const { kit } = this;
    const { at, axis } = this.mouth(s);
    const [side, up] = this.frame(axis);
    const seen = Math.min(1, t / 6, left / 4);
    for (let i = 0; i < DRAW.lines; i++) {
      const turn = i * 2.399;
      const head = (t * DRAW.pace * (1 + 0.3 * Math.sin(i * 5.1)) + i * 0.618) % 1;
      const line = Array.from({ length: 9 }, (_, n) => {
        const u = clamp(head - (n / 8) * DRAW.long, 0, 1);
        const far = DRAW.wide * (1 - u) ** 1.4 * (1 + 0.25 * Math.sin(i * 3.7)) + 1.2;
        const a = turn + u * u * DRAW.twist;
        const p = at
          .clone()
          .addScaledVector(axis, 1 + DRAW.deep * Math.sin(u * Math.PI) ** 0.8 * (1 - 0.5 * u))
          .addScaledVector(side, Math.cos(a) * far)
          .addScaledVector(up, Math.sin(a) * far);
        return p.setY(Math.max(p.y, groundAt(s.w.stage, p.x, p.z, p.y + 4) + 0.6));
      });
      kit.trails.add(
        line,
        (u) => 0.3 * Math.sin(Math.min(1, u * 1.15) * Math.PI) + 0.04,
        FROST,
        (u) => 0.75 * seen * Math.sin(head * Math.PI) * Math.sin(u * Math.PI),
      );
    }
  }

  private bell(s: Scene, t: number, turn: number): void {
    const { props } = this;
    const { at, axis } = this.mouth(s);
    const [side, up] = this.frame(axis);
    const size = ease((t - TURN.out) / 7) * (1 - ease((t - TURN.stow - 4) / (TURN.gone - 5)));
    if (size <= 0.02) return;
    const face = poised(axis, up);
    props.put("neck", at, face, size);
    props.put("plug", at, face, size, size * (1 + 0.8 * (turn - TURN.open)), size);
    for (let i = 0; i < PETALS; i++) {
      const a = ((i + 0.5) / PETALS) * TAU;
      const e = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
      const [c, k] = [Math.cos(turn), Math.sin(turn)];
      const along = axis.clone().multiplyScalar(c).addScaledVector(e, k);
      const out = e.clone().multiplyScalar(c).addScaledVector(axis, -k);
      const hinge = at.clone().addScaledVector(e, (BELL.throat + (i % 2) * BELL.lap) * size);
      props.put("petal", hinge, poised(along, out), size);
    }
  }

  private ring(s: Scene, { flight, last: giant }: Round, alpha: number): void {
    const { kit } = this;
    const { prev, now, off, dir, age, id, spec } = flight;
    const t = age + alpha - 1;
    const at = new Vector3().lerpVectors(prev, now, alpha).add(off);
    const far = wide(spec, t, giant) * ease(Math.min(1, 0.4 + t / 4));
    const seen = Math.min(1, (spec.life - t) / 10);
    if (seen <= 0) return;
    const [side, up] = this.frame(dir);
    const hoop = (from: number, to: number, deep: number, color: V, k: number): void =>
      kit.arcs.sheet(
        49,
        5,
        (i, v) => {
          const a = (i / 48) * TAU;
          const [c, e] = [Math.cos(a) * mix(from, to, v), Math.sin(a) * mix(from, to, v)];
          const back = deep * (1 - v) ** 2;
          return [
            at.x + side.x * c + up.x * e - dir.x * back,
            at.y + side.y * c + up.y * e - dir.y * back,
            at.z + side.z * c + up.z * e - dir.z * back,
          ];
        },
        color,
        ARC.slash,
        (id * 0.31) % 7,
        () => k,
        () => 1,
      );
    hoop(far * 0.66, far * 1.04, far * RING.deep, kit.sides.tone(s.f.team, 1.9, 0.12), 0.9 * seen);
    for (let i = 1; i <= RING.trail; i++) {
      const behind = i * (1.7 + far * 0.24);
      if (behind > t * flight.v.length()) break;
      const back = at.clone().addScaledVector(dir, -behind);
      kit.loop(
        xyz(back),
        xyz(side),
        xyz(up),
        far * (1 - 0.13 * i),
        (0.46 + far * 0.07) * (1 - 0.14 * i),
        kit.sides.tone(s.f.team, 1.9, 0.12),
        0.95 * seen * (1 - 0.16 * i),
      );
    }
    if (giant) hoop(far * 1.8, far * 2.25, far * 0.7, FROST, 0.5 * seen);
  }

  private furrow(stage: Stage, { flight, last: giant }: Round, alpha: number): void {
    const { kit } = this;
    const { prev, now, off, dir, age, id } = flight;
    const t = age + alpha - 1;
    const left = 1 - t / FURROW.life;
    const at = new Vector3().lerpVectors(prev, now, alpha).add(off);
    const low = groundAt(stage, at.x, at.z, at.y);
    const high = 1 - (at.y - low) / FURROW.most;
    if (left <= 0 || high <= 0) return;
    const flat = Math.hypot(dir.x, dir.z) || 1;
    const way = [dir.x / flat, dir.z / flat] as const;
    const span = giant ? 9 + 1.7 * t : 5 + 1.1 * t;
    const tall =
      (giant ? 7.5 : 2.6) * ease(t / 4) * Math.min(1, left * 2.4) * Math.min(1, high * 2);
    const lit = kit.lit(stage, at.x, low + 3, at.z);
    const crests = Array.from({ length: 15 }, (_, i) => {
      const q = (i / 14) * 2 - 1;
      const back = q * q * span * 0.42;
      const [x, z] = [
        at.x + way[1] * q * span - way[0] * back,
        at.z - way[0] * q * span - way[1] * back,
      ];
      const y = groundAt(stage, x, z, at.y);
      return {
        x,
        z,
        way,
        out: 0,
        low: y - 0.25,
        tall:
          tall *
          (1 - Math.abs(q) ** 2.4) *
          (1 + 0.16 * Math.sin(q * 7 + id * 1.7) + 0.1 * Math.sin(q * 15 - id)),
        flop: 0.5 + 0.5 * (1 - left),
        lit,
        run: q * span,
        worn: Math.min(1, left * 1.4),
        alpha: Math.min(1, left * 2.4),
        wet: kit.lapped([x, y, z]),
      };
    });
    billow(kit.arcs, kit.air, crests, CURL, kit.dust, (id * 0.37) % 7);
  }

  override clear(): void {
    this.ripples.clear();
    this.cracks.clear();
    this.dust.clear();
    this.run = -1;
    this.doomed = -999;
  }
}
