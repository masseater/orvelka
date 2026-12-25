import { Quaternion, Vector3, type BufferGeometry } from "three/webgpu";
import { DEG, clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { SHAFT } from "#/effects/beams.ts";
import { GLOW } from "#/effects/glows.ts";
import { ASH, SOOT, STEAM } from "#/effects/kit.ts";
import { BOOK } from "#/effects/plume.ts";
import { ARC } from "#/effects/trails.ts";
import { lin, type V } from "#/render/index.ts";
import { groundAt, type SimEvent } from "#/sim/index.ts";
import { gain, xyz } from "#/vec.ts";
import { Cracks } from "./cracks.ts";
import { Props, poised } from "./props.ts";
import { POLISHED, box, joined, solid, turned } from "./shapes.ts";
import { Showpiece, type Backstage, type Round, type Scene } from "./showpiece.ts";
import { Spouts } from "./spouts.ts";

const FLEET = {
  ships: 7,
  far: 360,
  apart: 21 * DEG,
  size: [1.2, 1.5, 1.4],
  bow: 0.42,
  up: 13,
  down: 46,
  deep: 150,
  held: 26,
  haze: 0.62,
} as const;
const GUNS = [
  [62, 24],
  [44, 32],
  [-68, 24],
] as const;
const ARCH = { lead: 10, high: 90, long: 0.3, end: 0.8, fade: 9 };
const ROUND = { size: 1.35, giant: 6.2, streak: 44 };
const PILLAR = { r: 2.6, tall: 27, life: 36 };
const BLAST = { ring: 11, r: 17, tall: 40, far: 40 };
const LAMP = { from: 11, gap: 1 };
const WAVE = { from: 15, to: 30, keep: 9 };
const UP = new Vector3(0, 1, 0);
const FRONT = new Vector3(0, 0, 1);
const NAVY: V = [0.075, 0.09, 0.125];
const GREY: V = [0.17, 0.19, 0.23];
const LEAD: V = [0.33, 0.09, 0.05];
const STEEL: V = [0.2, 0.21, 0.23];
const COPPER: V = [0.62, 0.3, 0.12];
const FLAG: V = lin(0xff6a1a);
const FIRE: V = [6.4, 3.5, 1.3];

interface Arch {
  from: Vector3;
  to: Vector3;
  at: number;
}

const bar = (from: V, to: V, r: number): V[][] => {
  const way = new Vector3(...to).sub(new Vector3(...from));
  const q = poised(way, new Vector3(1, 0, 0));
  return box([-r, 0, -r], [r, way.length(), r]).map((face) =>
    face.map((p) => xyz(new Vector3(...p).applyQuaternion(q).add(new Vector3(...from)))),
  );
};
const deck = (x: number, to: number, y: number, up: number, half: number): V[][] =>
  box([x, y, -half], [to, up, half]);

const ship = (): BufferGeometry => {
  const hull: V[][] = [];
  const line: V[] = [
    [-72, 0, 0],
    [-80, 15, 0],
    [-40, 14, 0],
    [40, 14, 0],
    [92, 23, 0],
    [78, 0, 0],
  ];
  const wide = [7, 9, 12, 12, 0.6, 5];
  const side = (k: number): V[] => line.map(([x, y], i): V => [x, y, wide[i]! * k]);
  const [port, star] = [side(1), side(-1)];
  for (let i = 0; i < line.length; i++) {
    const j = (i + 1) % line.length;
    hull.push([port[i]!, star[i]!, star[j]!, port[j]!]);
  }
  hull.push([port[5]!, port[4]!, port[3]!, port[2]!, port[1]!, port[0]!]);
  hull.push([star[0]!, star[1]!, star[2]!, star[3]!, star[4]!, star[5]!]);
  const tower = [
    [-6, 24, 24, 31, 8],
    [-2, 20, 31, 38, 7],
    [0, 17, 38, 41, 5],
    [-3, 21, 41, 44, 6.5],
    [1, 16, 44, 51, 5],
    [-2, 19, 51, 54, 6],
    [3, 13, 54, 60, 3.5],
    [-1, 17, 60, 62, 4],
  ] as const;
  const upper = [
    deck(-40, 28, 14, 24, 9.5),
    ...tower.map(([x, to, y, up, half]) => deck(x, to, y, up, half)),
    bar([4, 60, 3], [8, 84, 0], 0.9),
    bar([12, 60, 0], [8, 84, 0], 0.9),
    bar([4, 60, -3], [8, 84, 0], 0.9),
    deck(4, 12, 82, 86, 2.2),
    deck(7.3, 8.7, 86, 98, 0.7),
    bar([-16, 23, 0], [-23, 52, 0], 5.4),
    bar([-34, 23, 0], [-41, 46, 0], 4.6),
    deck(-58, -44, 14, 27, 7),
    deck(-55, -47, 27, 36, 4.5),
    bar([-51, 36, 0], [-55, 66, 0], 0.9),
    deck(-59, -49, 50, 51.6, 0.8),
  ].flat();
  const guns = GUNS.flatMap(([x, y]) => [
    ...deck(x - 8, x + 8, y - 8, y, 7),
    ...bar([x - 3.4, y - 3, 5], [x - 3.4, y + 14, 27], 1.2),
    ...bar([x + 3.4, y - 3, 5], [x + 3.4, y + 14, 27], 1.2),
  ]);
  return joined([
    solid(hull, (_x, y) => (y < 4 ? LEAD : NAVY)),
    solid(upper, (_x, y) => (y > 62 || (y > 44 && y < 53) ? NAVY : GREY)),
    solid(guns, () => NAVY),
  ]);
};

const shell = (): BufferGeometry =>
  solid(
    turned(
      [
        [0, 0],
        [0.86, 0],
        [1, 0.4],
        [1, 0.9],
        [1.05, 0.95],
        [1.05, 1.3],
        [1, 1.35],
        [1, 3.1],
        [0.86, 3.9],
        [0.55, 4.7],
        [0, 5.4],
      ],
      14,
    ),
    (_x, y) => (y > 0.93 && y < 1.33 ? COPPER : y > 3.9 ? NAVY : STEEL),
    POLISHED,
  );

export class Semaphore extends Showpiece {
  private readonly ships: Props<"ship">;
  private readonly props: Props<"shell">;
  private readonly cracks: Cracks;
  private readonly dust: Spouts;
  private rounds: Round[] = [];
  private arches: Arch[] = [];
  private flags: Record<"gun" | "gunL", readonly [Vector3, Vector3]>[] = [];
  private beat = 0;
  private called = -999;
  private left = -999;
  private yaw = 0;
  private readonly sea = new Vector3();

  constructor(backstage: Backstage, tag: string) {
    super(backstage, tag);
    const { kit, group } = backstage;
    this.cracks = new Cracks(kit);
    this.dust = new Spouts(kit);
    this.ships = new Props(group, { ship: [ship(), FLEET.ships] }, FLEET.haze);
    this.props = new Props(group, { shell: [shell(), 24] });
  }

  override open(s: Scene): void {
    const { f, foe } = s;
    this.rounds = [];
    this.arches = [];
    this.flags = [];
    this.called = this.beat;
    this.left = -999;
    this.yaw = foe ? Math.atan2(foe.x - f.x, foe.z - f.z) : f.yaw;
    this.sea.set(f.x, Math.min(0, groundAt(s.w.stage, f.x, f.z, f.y + 4)), f.z);
    for (let i = 0; i < FLEET.ships; i++) {
      const at = this.berth(i, ((i * 37) % 60) - 30);
      this.kit.clouds.add({
        at: [at.x, at.y + 4, at.z],
        vel: [this.kit.r(0.1), 0.02, this.kit.r(0.1)],
        size: 24,
        wide: 3.4,
        grow: 0.1,
        life: 150,
        tint: STEAM,
        alpha: 0.42,
        from: 9,
        drag: 0.99,
      });
    }
  }

  private answer(i: number): void {
    const { kit } = this;
    const [, tall] = FLEET.size;
    const at = xyz(this.berth(i, 6, 58 * tall));
    kit.glows.add(GLOW.star, { at, size: 34, color: [6, 5.4, 4.2], life: 7, hold: 0.4 });
    kit.glows.add(GLOW.orb, { at, size: 22, color: [3.4, 2.8, 1.8], life: 9, hold: 0.4 });
  }

  private berth(i: number, x: number, y = 0): Vector3 {
    const a = this.yaw + (i - (FLEET.ships - 1) / 2) * FLEET.apart;
    const far = FLEET.far * (1 + 0.1 * ((i * 5) % 3));
    return new Vector3(
      this.sea.x - Math.sin(a) * far + Math.cos(this.yaw) * x,
      this.sea.y + y,
      this.sea.z - Math.cos(a) * far - Math.sin(this.yaw) * x,
    );
  }

  override fired(_s: Scene, r: Round): void {
    this.rounds.push(r);
  }

  override spent(_s: Scene, r: Round): void {
    this.rounds = this.rounds.filter((q) => q !== r);
  }

  override grounded(s: Scene, e: SimEvent, r: Round): boolean {
    if (e.t !== "blast") return false;
    const { stage } = s.w;
    const floor = groundAt(stage, e.x, e.z, e.y + 3);
    if (r.last) this.doom(s, [e.x, floor, e.z]);
    else this.burst(s, [e.x, e.y, e.z], floor);
    return true;
  }

  private burst(s: Scene, at: V, floor: number): void {
    const { kit } = this;
    const { stage } = s.w;
    const low = at[1] - floor < 6;
    kit.glows.add(GLOW.star, { at, size: 15, color: [5.4, 4.2, 2.6], life: 4, hold: 0.6 });
    kit.glows.add(GLOW.orb, {
      at,
      size: 15,
      color: [2.4, 1, 0.26],
      alpha: 0.8,
      life: 10,
      hold: 0.3,
    });
    for (let i = 0; i < 2; i++)
      kit.clouds.add({
        at: [at[0] + kit.r(3), at[1] + (low ? 3 : 0), at[2] + kit.r(3)],
        book: BOOK.blast,
        size: kit.r(8, 6),
        grow: 0.1,
        life: kit.r(34, 26),
        tint: SOOT,
        alpha: 0.66,
        fire: 1.2,
        vel: [0, 0.1, 0],
        rush: 1.7,
        tilt: 3,
      });
    kit.sparks(at, 12, 2.4, { size: 0.2, life: 24, floor });
    kit.quake(...at, 0.9, s.f.slot);
    if (!low) return;
    this.dust.add(stage, {
      at: [at[0], floor, at[2]],
      r: PILLAR.r * kit.r(1.2, 0.8),
      tall: PILLAR.tall * kit.r(1.25, 0.75),
      life: PILLAR.life * kit.r(1.15, 0.85),
      lean: [kit.r(0.12), kit.r(0.12)],
      body: null,
      spray: kit.dust,
      thick: 1.7,
    });
    kit.skirt([at[0], floor, at[2]], 14, { stage, tall: 3, alpha: 0.6, life: 30 });
    kit.debris([at[0], floor + 1, at[2]], 5, 1.5, floor, { paint: kit.dust, size: 0.6 });
    kit.marks.add(GLOW.scar, {
      at: [at[0], floor + 0.24, at[2]],
      size: 8,
      color: [0.03, 0.024, 0.022],
      alpha: 0.8,
      life: 420,
      spin: 0,
    });
  }

  private doom(s: Scene, at: V): void {
    const { kit } = this;
    const { stage } = s.w;
    const [x, y, z] = at;
    this.cracks.add(stage, at, BLAST.far, 2.2, 120);
    kit.boom([x, y + 7, z], BLAST.r, { stage, long: 1.25, lumps: 18, paint: kit.dust });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + kit.r(0.2);
      const [c, e] = [Math.cos(a), Math.sin(a)];
      const far = BLAST.ring * (i % 2 ? 1 : 1.5);
      const [px, pz] = [x + c * far, z + e * far];
      this.dust.add(stage, {
        at: [px, groundAt(stage, px, pz, y + 4), pz],
        r: kit.r(3.8, 2.6),
        tall: BLAST.tall * kit.r(1.1, 0.62) * (i % 2 ? 1 : 0.7),
        life: kit.r(56, 42),
        lean: [c * 0.42, e * 0.42],
        body: null,
        spray: i % 3 ? kit.dust : gain(ASH, 1.4),
        thick: 2.1,
      });
    }
    kit.skirt(at, 42, { stage, tall: 8, alpha: 0.85, life: 62 });
    kit.glows.add(GLOW.star, {
      at: [x, y + 12, z],
      size: 78,
      color: [6, 4.8, 3.2],
      life: 7,
      hold: 0.5,
    });
    for (const [size, grow, k] of [
      [10, 7, 2],
      [6, 4.4, 1.3],
    ] as const)
      kit.marks.add(GLOW.disc, {
        at: [x, y + 0.5, z],
        size,
        grow,
        color: k > 1.5 ? kit.sides.tone(s.f.team, k, 0.4) : [2.6, 2, 1.3],
        alpha: 0.9,
        life: 15,
        spin: 0,
        hold: 0.35,
      });
    kit.sparks([x, y + 8, z], 60, 5.2, { size: 0.34, life: 44, floor: y });
    kit.lamps.flash([x, y + 18, z], [1, 0.72, 0.42], 9000, 20);
    kit.quake(x, y, z, 4.2, s.f.slot);
  }

  private volley(s: Scene, n: number, at: number): void {
    const { kit } = this;
    const { foe, f } = s;
    const i = (n * 3) % FLEET.ships;
    const [x, y] = GUNS[(n * 2) % GUNS.length]!;
    const [wide, tall] = FLEET.size;
    const from = this.berth(i, x * wide, (y + 16) * tall);
    const to = foe ?? f;
    this.arches.push({
      from,
      to: new Vector3(to.x + kit.r(16), to.y + 104, to.z + kit.r(16)),
      at,
    });
    kit.glows.add(GLOW.star, { at: xyz(from), size: 40, color: FIRE, life: 6, hold: 0.5 });
    kit.glows.add(GLOW.orb, {
      at: xyz(from),
      size: 64,
      color: [2.2, 1.05, 0.34],
      alpha: 0.8,
      life: 11,
      hold: 0.3,
    });
    const way = new Vector3(Math.sin(this.yaw), 0.6, Math.cos(this.yaw));
    for (let k = 0; k < 2; k++)
      kit.clouds.add({
        at: xyz(from.clone().addScaledVector(way, 4 + k * 12)),
        book: BOOK.blast,
        vel: [way.x * (0.7 + k * 0.5), 0.3, way.z * (0.7 + k * 0.5)],
        size: 13 + k * 5,
        grow: 0.3,
        life: 48,
        tint: [0.36, 0.33, 0.31],
        alpha: 0.7,
        fire: 1.1,
        drag: 0.93,
        rush: 1.4,
        tilt: 3,
      });
  }

  override tick(s: Scene): void {
    this.beat++;
    this.cracks.tick();
    this.dust.tick();
    this.arches = this.arches.filter((q) => this.beat - q.at < ARCH.lead + ARCH.fade);
    const now = this.since(s);
    const spawns = s.f.action?.spawns;
    if (now >= 0 && spawns)
      spawns.forEach((q, n) => {
        if (q.at - ARCH.lead !== now) return;
        this.volley(s, n, this.beat);
        if (n % 2) this.volley(s, n * 5 + 3, this.beat);
      });
    const lit = now - LAMP.from;
    if (lit >= 0 && lit % LAMP.gap === 0 && lit < LAMP.gap * FLEET.ships)
      this.answer(((lit / LAMP.gap) * 3) % FLEET.ships);
    if (now >= WAVE.from && now < WAVE.to)
      this.flags.push({ gun: this.staff(s, "gun"), gunL: this.staff(s, "gunL") });
    if (this.flags.length > WAVE.keep || now >= WAVE.to) this.flags.shift();
    const over = now < 0 || now > (spawns?.at(-1)?.at ?? 0) + FLEET.held;
    if (this.left < this.called && over) this.left = this.beat;
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.cracks.draw(alpha);
    this.dust.draw(alpha, eye);
    this.fleet(alpha);
    for (const q of this.arches) this.arch(q, alpha);
    this.props.begin();
    for (const r of this.rounds) this.falling(s, r, alpha);
    this.props.end();
    this.wave();
  }

  private staff({ actor }: Scene, hand: "gun" | "gunL"): readonly [Vector3, Vector3] {
    const [tip, grip] = [actor.point(hand), actor.point(hand === "gun" ? "@wristR" : "@wristL")];
    return [tip.clone().lerp(grip, 0.62), tip.addScaledVector(tip.clone().sub(grip), 0.12)];
  }

  private wave(): void {
    const n = this.flags.length;
    if (n < 2) return;
    for (const hand of ["gun", "gunL"] as const)
      this.kit.arcs.sheet(
        n,
        5,
        (i, v) => {
          const [root, tip] = this.flags[i]![hand];
          return xyz(new Vector3().lerpVectors(root, tip, v));
        },
        gain(FLAG, 1.7),
        ARC.slash,
        hand.length * 0.31,
        (u) => 0.95 * u,
        (i) => (i + 1) / n,
      );
  }

  private fleet(alpha: number): void {
    this.ships.begin();
    const t = this.beat - this.called + alpha - 1;
    const gone = this.left > this.called ? (this.beat - this.left + alpha - 1) / FLEET.down : 0;
    if (gone < 1)
      for (let i = 0; i < FLEET.ships; i++) {
        const up = ease((t - ((i * 3) % FLEET.ships)) / FLEET.up);
        if (up <= 0) continue;
        const at = this.berth(i, 0, -FLEET.deep * (1 - up * (1 - ease(gone))) - 1);
        const turn = this.yaw + (i % 2 ? 1 : -1) * FLEET.bow;
        this.ships.put("ship", at, new Quaternion().setFromAxisAngle(UP, turn), ...FLEET.size);
      }
    this.ships.end();
  }

  private arch({ from, to, at }: Arch, alpha: number): void {
    const t = this.beat - at + alpha - 1;
    const head = Math.min(1, t / ARCH.lead) * ARCH.end;
    const fade = 1 - clamp((t - ARCH.lead) / ARCH.fade, 0, 1);
    const tail = clamp(head - ARCH.long - (1 - fade) * 0.3, 0, 1);
    const spot = (u: number): Vector3 => {
      const p = new Vector3().lerpVectors(from, to, u);
      p.y += ARCH.high * 4 * u * (1 - u);
      return p;
    };
    this.kit.trails.add(
      Array.from({ length: 16 }, (_, i) => spot(mix(tail, head, i / 15))),
      (u) => 2.2 * Math.sin(Math.min(1, u * 1.06) * Math.PI) ** 0.8 * (0.35 + u) + 0.06,
      FIRE,
      (u) => u * fade * 0.7,
    );
  }

  private falling(s: Scene, { flight, last }: Round, alpha: number): void {
    const { kit } = this;
    const { team } = s.f;
    const { prev, now, off, dir } = flight;
    const at = new Vector3().lerpVectors(prev, now, alpha).add(off);
    const size = last ? ROUND.giant : ROUND.size;
    const back = dir.clone().negate();
    const butt = at.clone().addScaledVector(back, size * 5.4);
    this.props.put("shell", butt, poised(dir, FRONT), size);
    const long = ROUND.streak * (last ? 2.4 : 1);
    kit.beams.put(
      xyz(butt),
      xyz(butt.clone().addScaledVector(back, long)),
      size * (last ? 0.95 : 0.8),
      last ? FIRE : kit.sides.tone(team, 1.5, 0.2),
      SHAFT.flame,
      1,
      flight.id * 0.137,
    );
    kit.trails.add(
      [0, 0.35, 1].map((u) => butt.clone().addScaledVector(back, u * long * 1.3)),
      (u) => size * 1.5 * (1 - u) + 0.1,
      kit.sides.tone(team, 1.9, 0.35),
      (u) => 0.75 * (1 - u) ** 1.4,
    );
    const { foe } = s;
    if (!last || !foe) return;
    const floor = groundAt(s.w.stage, at.x, at.z, foe.y + 4);
    const high = clamp((at.y - floor) / 100, 0, 1);
    for (const [far, wide] of [
      [34, 1.1],
      [20, 0.8],
    ] as const)
      kit.hoop(
        s.w.stage,
        [at.x, floor, at.z],
        10 + far * high,
        wide,
        kit.sides.tone(team, 2.2, 0.35),
        0.95 * (1 - high * 0.5),
      );
  }

  override clear(): void {
    this.rounds = [];
    this.arches = [];
    this.flags = [];
    this.called = this.left = -999;
    this.cracks.clear();
    this.dust.clear();
  }
}
