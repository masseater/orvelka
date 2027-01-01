import { Quaternion, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { ease, mix } from "#/motion/index.ts";
import { SHAFT } from "#/effects/beams.ts";
import { GLOW } from "#/effects/glows.ts";
import { ASH, BEHIND, STEAM } from "#/effects/kit.ts";
import { BOOK } from "#/effects/plume.ts";
import { lin, type V } from "#/render/index.ts";
import { groundAt, type SimEvent } from "#/sim/index.ts";
import { gain, xyz } from "#/vec.ts";
import { Cracks } from "./cracks.ts";
import { Props, poised } from "./props.ts";
import { Scraps } from "./scraps.ts";
import { POLISHED, box, joined, solid, turned } from "./shapes.ts";
import { SHELL_LONG, shell } from "./shell.ts";
import { Showpiece, type Backstage, type Round, type Scene } from "./showpiece.ts";
import { Spouts } from "./spouts.ts";

const UP = new Vector3(0, 1, 0);
const STAKES = [
  { x: 9.5, z: 4, at: 11 },
  { x: -9.5, z: 4, at: 14 },
  { x: 8, z: -9, at: 18 },
  { x: -8, z: -9, at: 20 },
] as const;
const DEPLOY = { from: 2, reach: 7, raised: 8, fall: 3, stow: 124, gone: 10, hip: 7.4, collar: 5 };
const PILE = { long: 13, deep: 3.4, thick: 1.15 };
const PAIR = 2;
const ROUND = { size: 1.05, streak: 11 };
const GIANT = { size: 3.7, small: 1.1, grown: 7, apart: 5, short: 9, streak: 34 };
const FLASH = { life: 5, giant: 9 };
const STEADY = { orb: 17, seen: 0.13, stays: 9, lamp: 1100, lit: 18, shake: 0.45, wake: 0.4 };
const HEAT = { shot: 0.13, cool: 0.006 };
const YELLOW: V = lin(0xe0a02c);
const BLACK: V = [0.03, 0.03, 0.034];
const STEEL: V = [0.26, 0.27, 0.29];
const BRASS: V = [0.72, 0.42, 0.13];
const FIRE: V = [6.4, 3.4, 1.2];
const EMBER: V = [2.9, 1.5, 0.5];
const GLARE: V = [2.2, 0.86, 0.2];
const POWDER: V = [0.34, 0.3, 0.27];
const GROOVE: V = [0.05, 0.04, 0.034];

type Gun = "cannonL" | "cannonR";

interface Flash {
  gun: Gun;
  born: number;
  giant: boolean;
}

const SIDES = 6;
const BAND = { from: 6.2, step: 0.6, rows: 7 };
const striped = (x: number, y: number, z: number): V => {
  const side = Math.floor((Math.atan2(-z, x) / (Math.PI * 2) + 1) * SIDES);
  return (side + Math.floor((y - BAND.from) / BAND.step)) % 4 < 2 ? YELLOW : BLACK;
};
const top = BAND.from + BAND.step * BAND.rows;

const shapes = () =>
  ({
    pile: [
      joined([
        solid(
          turned(
            [
              [0, 0],
              [0.62, 2.2],
              [0.62, BAND.from],
            ],
            SIDES,
          ),
          () => STEEL,
          POLISHED,
        ),
        solid(
          turned(
            Array.from({ length: BAND.rows + 1 }, (_, i) => [0.92, BAND.from + i * BAND.step]),
            SIDES,
          ),
          striped,
        ),
        solid(
          turned(
            [
              [0.62, BAND.from],
              [0.92, BAND.from],
            ],
            SIDES,
          ),
          () => BLACK,
        ),
        solid(
          turned(
            [
              [0.92, top],
              [1.2, top],
              [1.2, top + 1],
              [0, top + 1],
            ],
            SIDES,
          ),
          () => STEEL,
          POLISHED,
        ),
      ]),
      STAKES.length,
    ],
    collar: [
      joined([
        solid(box([-1.5, -1.5, -1.5], [1.5, 1.5, 1.5]), () => YELLOW),
        ...[-1, 0, 1].map((y) =>
          solid(box([-1.66, y - 0.24, -1.66], [1.66, y + 0.24, 1.66]), () => (y ? STEEL : BLACK)),
        ),
      ]),
      STAKES.length,
    ],
    arm: [
      joined([
        solid(box([-0.8, 0, -0.62], [0.8, 1, 0.62]), () => YELLOW),
        solid(box([-0.5, 0, -0.85], [0.5, 1, 0.85]), () => BLACK),
      ]),
      STAKES.length,
    ],
    shell: [shell(BRASS, YELLOW, BLACK), 14],
    casing: [
      solid(
        turned(
          [
            [0, 0],
            [1, 0],
            [1, 0.24],
            [0.84, 0.36],
            [0.84, 3.1],
            [0.66, 3.4],
            [0, 3.2],
          ],
          12,
        ),
        () => BRASS,
        POLISHED,
      ),
      12,
    ],
  }) as const;

export class Bollard extends Showpiece {
  private readonly props: Props<"pile" | "collar" | "arm" | "shell" | "casing">;
  private readonly cracks = new Cracks(this.kit);
  private readonly dust = new Spouts(this.kit);
  private readonly scraps = new Scraps<"casing">();
  private readonly giants = new Map<Round, number>();
  private flashes: Flash[] = [];
  private grooves: Vector3[][] = STAKES.map(() => []);
  private firm = false;
  private run = -1;
  private beat = 0;
  private heat = 0;
  private slid = -999;
  private ablaze = -999;
  private doomed = -999;
  private readonly was = new Vector3();

  constructor(backstage: Backstage, tag: string) {
    super(backstage, tag);
    this.props = new Props(backstage, shapes());
  }

  override open(s: Scene): void {
    const { f, w } = s;
    this.firm = f.y - groundAt(w.stage, f.x, f.z, f.y + 4) < 2;
    this.run = 0;
    this.heat = 0;
    this.flashes = [];
    this.giants.clear();
    this.grooves = STAKES.map(() => []);
    this.was.set(f.x, f.y, f.z);
  }

  override fired(s: Scene, r: Round): void {
    if (r.look === "missile") return this.launch(s, r);
    const { f } = s;
    const [dx, dz] = [r.from.x - f.x, r.from.z - f.z];
    const left = dx * Math.cos(f.yaw) > dz * Math.sin(f.yaw);
    const giant = r.n >= (f.action?.spawns?.length ?? 99) - PAIR;
    if (giant) this.giants.set(r, left ? 1 : -1);
    this.flashes.push({ gun: left ? "cannonL" : "cannonR", born: this.beat, giant });
    this.heat = Math.min(1, this.heat + HEAT.shot * (giant ? 3 : 1));
    this.blast(s, r, left ? 1 : -1, giant ? 1 : 0.45);
    if (giant && r.last) this.uproar(s);
  }

  private side(yaw: number, x: number, z: number): V {
    return [Math.cos(yaw) * x + Math.sin(yaw) * z, 0, Math.cos(yaw) * z - Math.sin(yaw) * x];
  }

  private launch(s: Scene, r: Round): void {
    const { kit } = this;
    const at = xyz(r.from);
    const { dir } = r.flight;
    kit.glows.add(GLOW.star, { at, size: 7, color: [5, 3.6, 2], life: 4, hold: 0.5 });
    for (let i = 0; i < 3; i++)
      kit.clouds.add({
        at,
        vel: [-dir.x * 0.5 + kit.r(0.3), 0.12 + kit.r(0.2, 0), -dir.z * 0.5 + kit.r(0.3)],
        size: kit.r(3, 2),
        grow: 0.13,
        life: kit.r(44, 30),
        tint: STEAM,
        alpha: 0.6,
        drag: 0.93,
        from: kit.r(10, 5),
        lit: kit.lit(s.w.stage, ...at),
        rush: 1.4,
        tilt: 3,
      });
  }

  private blast(s: Scene, r: Round, left: number, k: number): void {
    const { kit } = this;
    const { f, w, actor } = s;
    const at = xyz(r.from);
    const { dir } = r.flight;
    const ahead: V = [at[0] + dir.x * 6 * k, at[1], at[2] + dir.z * 6 * k];
    const giant = k === 1;
    if (giant) {
      kit.glows.add(GLOW.star, {
        at: ahead,
        size: 30,
        color: [6, 4.6, 2.8],
        life: 4,
        hold: 0.5,
        front: -BEHIND,
      });
      kit.glows.add(GLOW.orb, {
        at: ahead,
        size: 30,
        color: GLARE,
        alpha: 0.6,
        life: 8,
        hold: 0.3,
        front: -BEHIND * 2,
      });
    } else this.ablaze = this.beat;
    kit.glows.add(GLOW.disc, {
      at: ahead,
      normal: xyz(dir),
      size: 9 * k,
      grow: 5 * k,
      color: [2.6, 1.9, 1.1],
      alpha: 0.7,
      life: 9,
      spin: 0,
      hold: 0.3,
    });
    const across = this.side(f.yaw, left, 0);
    for (let i = 0; i < 4; i++) {
      const out = i < 2 ? 0 : (i === 2 ? 1 : -1) * 1.1;
      const far = i < 2 ? 1.4 + i * 1.1 : 0.7;
      kit.clouds.add({
        at: [at[0] + dir.x * 5 * k * far, at[1] + dir.y * 5 * k, at[2] + dir.z * 5 * k * far],
        vel: [
          (dir.x * far + across[0] * out) * 1.5 * k,
          0.1 + kit.r(0.1),
          (dir.z * far + across[2] * out) * 1.5 * k,
        ],
        book: BOOK.blast,
        size: 9 * k * kit.r(1.2, 0.8),
        grow: 0.3 * k,
        life: kit.r(48, 34),
        tint: gain(ASH, 0.8),
        alpha: 0.75,
        fire: giant ? 1.2 : 0.95,
        drag: 0.9,
        lift: 0.003,
        rush: 1.5,
        tilt: 3,
      });
    }
    this.roll(s, k === 1 ? 7 : 7, k);
    if (r.n % 2 || k === 1) this.shudder(s, k);
    this.scraps.add({
      name: "casing",
      at: actor.point(left > 0 ? "cannonL" : "cannonR", [0, 0.4, -7]),
      v: new Vector3(across[0] * 0.55 - dir.x * 0.3, 0.85, across[2] * 0.55 - dir.z * 0.3),
      q: poised(dir, UP),
      axis: new Vector3(...kit.around()),
      spin: kit.r(0.4, 0.2) * left,
      size: k === 1 ? [1.15, 1.15, 1.15] : [0.62, 0.62, 0.62],
      life: 110,
    });
    actor.motion.kick("pz", -16 * k);
    actor.motion.kick("chestX", -3 * k);
    kit.lamps.flash(ahead, [1, 0.72, 0.42], giant ? 5200 : STEADY.lamp, giant ? 10 : STEADY.lit);
    kit.quake(...at, giant ? 2.6 : STEADY.shake, f.slot);
    if (w.stage && k === 1)
      kit.sparks(at, 26, 4.2, { way: xyz(dir), spread: 0.4, size: 0.24, life: 26, floor: f.y });
  }

  private roll(s: Scene, n: number, k: number): void {
    const { kit } = this;
    const { f, w } = s;
    for (let i = 0; i < n; i++) {
      const a = ((i + kit.r(1, 0)) / n - 0.5) * Math.PI * 1.3;
      const way = this.side(f.yaw, Math.sin(a), Math.cos(a));
      const far = kit.r(13, 5);
      const [x, z] = [f.x + way[0] * far, f.z + way[2] * far];
      const size = kit.r(6.4, 4) * (0.7 + 0.5 * k);
      const y = groundAt(w.stage, x, z, f.y + 4) + size * 0.4;
      const push = kit.r(0.62, 0.3) * (0.7 + k);
      kit.clouds.add({
        at: [x, y, z],
        vel: [way[0] * push, 0.03 + kit.r(0.05, 0), way[2] * push],
        size,
        grow: 0.16,
        life: kit.r(84, 56),
        tint: i % 2 ? POWDER : gain(kit.soil([x, y, z]), 0.8),
        alpha: 0.8,
        drag: 0.93,
        lift: 0.0012,
        from: kit.r(12, 5),
        lit: kit.lit(w.stage, x, y, z),
        rush: 1.3,
        tilt: 1.4,
      });
    }
  }

  private shudder(s: Scene, k: number): void {
    const { f, w } = s;
    this.kit.skirt([f.x, f.y, f.z], 20 + 10 * k, {
      stage: w.stage,
      from: 7,
      tall: 3.4 + 1.6 * k,
      alpha: 0.72,
      life: 34 + 10 * k,
    });
  }

  private uproar(s: Scene): void {
    const { kit } = this;
    const { f, w } = s;
    for (let i = 0; i < 9; i++) {
      const a = ((i + 0.5) / 9 - 0.5) * Math.PI * 1.25;
      const way = this.side(f.yaw, Math.sin(a), Math.cos(a));
      const [x, z] = [f.x + way[0] * 13, f.z + way[2] * 13];
      this.dust.add(w.stage, {
        at: [x, groundAt(w.stage, x, z, f.y + 4), z],
        r: kit.r(2.6, 1.7),
        tall: kit.r(13, 7),
        life: kit.r(38, 26),
        lean: [way[0] * 0.9, way[2] * 0.9],
        dirt: kit.dust,
        thick: 1.5,
      });
    }
    s.actor.motion.kick("pz", -46);
    s.actor.motion.kick("chestX", -9);
    s.actor.motion.kick("py", -20);
    kit.quake(f.x, f.y, f.z, 3.6, f.slot);
  }

  override grounded(s: Scene, e: SimEvent, r: Round): boolean {
    if (e.t !== "wall" || r.look === "missile") return false;
    this.crash(s, r, [e.x, e.y, e.z]);
    return true;
  }

  override struck(s: Scene, e: SimEvent, r: Round | undefined): void {
    if (r && r.look !== "missile") this.crash(s, r, [e.x, e.y, e.z]);
  }

  private crash(s: Scene, r: Round, at: V): void {
    const { kit } = this;
    const { stage } = s.w;
    const left = this.giants.get(r);
    if (left === undefined) {
      kit.boom(at, 4.4, { stage, scar: false, lumps: 3, soot: 0.7 });
      return;
    }
    const { dir } = r.flight;
    const spot: V = [
      at[0] + dir.z * left * GIANT.apart - dir.x * GIANT.short,
      at[1],
      at[2] - dir.x * left * GIANT.apart - dir.z * GIANT.short,
    ];
    kit.boom(spot, 14, {
      stage,
      long: 1.2,
      lumps: 12,
      soot: 0.6,
      paint: kit.dust,
      force: 0.3,
    });
    if (this.beat - this.doomed > 6) this.doom(s, at, dir);
  }

  private doom(s: Scene, at: V, dir: Vector3): void {
    const { kit } = this;
    const { stage } = s.w;
    const [x, , z] = at;
    this.doomed = this.beat;
    const y = groundAt(stage, x, z, at[1] + 4);
    kit.glows.add(GLOW.star, {
      at,
      size: 76,
      color: [5, 3.9, 2.4],
      life: 7,
      hold: 0.5,
      front: -BEHIND * 2,
    });
    kit.glows.add(GLOW.disc, {
      at,
      normal: xyz(dir),
      size: 12,
      grow: 8,
      color: kit.sides.tone(s.f.team, 2, 0.4),
      life: 15,
      spin: 0,
      hold: 0.4,
    });
    kit.lamps.flash([x, at[1] + 22, z], [1, 0.72, 0.42], 2600, 20);
    kit.quake(...at, 4.2, s.f.slot);
    kit.sparks(at, 54, 5, { size: 0.32, life: 42, floor: y });
    if (at[1] - y > 26) return;
    const ground: V = [x, y, z];
    this.cracks.add(stage, ground, 38, 2.1, 110);
    this.dust.crown(stage, ground, (i, c, e) => ({
      off: [c * (13 + (i % 2) * 6) + dir.x * 8, e * (13 + (i % 2) * 6) + dir.z * 8],
      r: kit.r(3.6, 2.4),
      tall: kit.r(34, 18),
      life: kit.r(52, 38),
      lean: [c * 0.4 + dir.x * 0.5, e * 0.4 + dir.z * 0.5],
      thick: 2,
    }));
    kit.skirt(ground, 40, { stage, tall: 5, alpha: 0.85, life: 58 });
  }

  override spent(_s: Scene, r: Round): void {
    this.giants.delete(r);
  }

  override tick(s: Scene): void {
    this.beat++;
    this.cracks.tick();
    this.dust.tick();
    this.scraps.tick(s.w.stage);
    this.flashes = this.flashes.filter(
      ({ born, giant }) => this.beat - born < (giant ? FLASH.giant : FLASH.life),
    );
    this.heat = Math.max(0, this.heat - HEAT.cool);
    const now = this.since(s);
    const { f } = s;
    if (now >= 0) this.run = now;
    else if (this.run >= 0) this.run = Math.max(this.run, DEPLOY.stow) + 1;
    if (now < 0 && this.run > DEPLOY.stow + DEPLOY.gone) this.run = -1;
    if (this.firm && now >= 0)
      STAKES.forEach((q, i) => {
        if (q.at === now) this.stamp(s, i);
      });
    const moved = Math.hypot(f.x - this.was.x, f.z - this.was.z);
    if (now > STAKES.at(-1)!.at && now < DEPLOY.stow && this.firm && moved > 0.25) this.plough(s);
    this.was.set(f.x, f.y, f.z);
    if (now >= 0) this.charge(s, now);
    if (this.beat - this.ablaze < STEADY.stays) this.burn(s);
    for (const [r, left] of this.giants) this.smoke(r, left);
    if (this.heat > 0.3 && this.beat % 3 === 0) this.fume(s);
    if (this.beat - this.slid > 90) this.grooves = STAKES.map(() => []);
  }

  private smoke({ flight }: Round, left: number): void {
    const { kit } = this;
    const { now, off, dir, v, age } = flight;
    const apart = left * GIANT.apart * ease(age / 14);
    for (let i = 0; i < 2; i++) {
      const back = (i / 2 + kit.r(0.2)) * v.length() + 7;
      kit.clouds.add({
        at: [
          now.x + off.x - dir.x * back + dir.z * apart,
          now.y + off.y - dir.y * back,
          now.z + off.z - dir.z * back - dir.x * apart,
        ],
        vel: [kit.r(0.12), kit.r(0.12), kit.r(0.12)],
        book: BOOK.blast,
        size: kit.r(3.6, 2.6),
        grow: 0.12,
        life: kit.r(52, 36),
        tint: POWDER,
        alpha: 0.72,
        fire: 1,
        drag: 0.95,
        rush: 1.7,
        tilt: 3,
      });
    }
  }

  private spot(at: Vector3, yaw: number, s: Scene, i: number): Vector3 {
    const { x, z } = STAKES[i]!;
    const way = this.side(yaw, x, z);
    const [px, pz] = [at.x + way[0], at.z + way[2]];
    return new Vector3(px, groundAt(s.w.stage, px, pz, at.y + 5), pz);
  }

  private stamp(s: Scene, i: number): void {
    const { kit } = this;
    const { stage } = s.w;
    const { f } = s;
    const spot = this.spot(this.was.set(f.x, f.y, f.z), f.yaw, s, i);
    const at = xyz(spot);
    const way = this.side(f.yaw, Math.sign(STAKES[i]!.x), 0);
    this.cracks.add(stage, at, 15, 1.1, 120);
    for (let k = 0; k < 3; k++)
      this.dust.add(stage, {
        at: [at[0] + kit.r(1), at[1], at[2] + kit.r(1)],
        r: kit.r(2.2, 1.4),
        tall: kit.r(15, 9),
        life: kit.r(38, 26),
        lean: [way[0] * 0.5 + kit.r(0.4), way[2] * 0.5 + kit.r(0.4)],
        dirt: kit.dust,
        thick: 1.8,
      });
    kit.skirt(at, 13, { stage, tall: 3, alpha: 0.75, life: 32 });
    kit.debris([at[0], at[1] + 1, at[2]], 8, 1.3, at[1], { clod: 1, size: 0.6 });
    const head: V = [at[0], at[1] + PILE.long - PILE.deep, at[2]];
    kit.glows.add(GLOW.star, { at: head, size: 7, color: [3, 2.3, 1.4], life: 4, hold: 0.5 });
    kit.sparks(head, 12, 1.8, { size: 0.16, life: 20, floor: at[1] });
    s.actor.motion.kick("py", -12);
    kit.quake(...at, 1.7, f.slot);
  }

  private plough(s: Scene): void {
    const { kit } = this;
    const { f, w } = s;
    this.slid = this.beat;
    const at = new Vector3(f.x, f.y, f.z);
    const go = at.clone().sub(this.was).normalize();
    STAKES.forEach((_, i) => {
      const spot = this.spot(at, f.yaw, s, i);
      const groove = this.grooves[i]!;
      if (!kit.wet(xyz(spot))) groove.push(spot);
      kit.clouds.add({
        at: [spot.x, spot.y + 1.4, spot.z],
        vel: [go.x * 0.4 + kit.r(0.3), kit.r(0.5, 0.25), go.z * 0.4 + kit.r(0.3)],
        size: kit.r(3.2, 2),
        grow: 0.16,
        life: kit.r(46, 30),
        tint: kit.soil(xyz(spot)),
        alpha: 0.8,
        drag: 0.92,
        lift: -0.008,
        from: kit.r(9, 4),
        lit: kit.lit(w.stage, spot.x, spot.y, spot.z),
        rush: 1.3,
        tilt: 2,
      });
    });
  }

  private burn(s: Scene): void {
    for (const gun of ["cannonL", "cannonR"] as const)
      this.kit.glows.add(GLOW.orb, {
        at: xyz(s.actor.point(gun, [0, 0, 3])),
        size: STEADY.orb,
        color: GLARE,
        alpha: STEADY.seen,
        life: 3,
        front: -BEHIND * 2,
      });
  }

  private charge(s: Scene, now: number): void {
    const { kit } = this;
    const spawns = s.f.action?.spawns;
    const left = (spawns?.at(-1)?.at ?? 0) - now;
    if (left <= 0 || left > 18) return;
    for (const gun of ["cannonL", "cannonR"] as const) {
      const at = s.actor.point(gun, [0, 0, 0.6]);
      const k = 1 - left / 18;
      kit.glows.add(GLOW.orb, {
        at: xyz(at),
        size: 2 + 7 * k,
        color: [3.6 * k + 0.6, 1.7 * k + 0.2, 0.5 * k],
        life: 3,
        alpha: 0.7,
      });
      const d = kit.around();
      const far = 8 + 4 * k;
      kit.glows.add(GLOW.streak, {
        at: [at.x + d[0] * far, at.y + d[1] * far, at.z + d[2] * far],
        vel: [-d[0] * far * 0.14, -d[1] * far * 0.14, -d[2] * far * 0.14],
        size: 0.22,
        color: [5, 3, 1.2],
        life: 7,
        drag: 1,
        stretch: 3,
      });
    }
  }

  private fume(s: Scene): void {
    const { kit } = this;
    for (const gun of ["cannonL", "cannonR"] as const) {
      const at = xyz(s.actor.point(gun, [0, 0.4, -kit.r(4, 0)]));
      kit.clouds.add({
        at,
        vel: [kit.r(0.05), kit.r(0.22, 0.12), kit.r(0.05)],
        size: 1.1,
        grow: 0.09,
        life: kit.r(54, 34),
        tint: STEAM,
        alpha: 0.42 * this.heat,
        drag: 0.97,
        from: 6,
        rush: 1.2,
        tilt: 3,
      });
    }
  }

  override draw(s: Scene, alpha: number, eye: Vector3): void {
    this.cracks.draw(alpha);
    this.dust.draw(alpha, eye);
    this.furrows();
    this.muzzles(s, alpha);
    this.props.begin();
    if (this.firm && this.run >= 0) this.anchors(s, this.run + alpha - 1);
    this.scraps.draw(this.props, alpha, eye);
    for (const r of this.rounds) if (r.look !== "missile") this.flying(s, r, alpha);
    this.props.end();
  }

  private anchors(s: Scene, t: number): void {
    const { actor } = s;
    const out =
      ease((t - DEPLOY.from) / DEPLOY.reach) * (1 - ease((t - DEPLOY.stow - 3) / DEPLOY.gone));
    if (out <= 0.02) return;
    STAKES.forEach(({ x, z, at }, i) => {
      const spot = this.spot(actor.at, actor.yaw, s, i);
      const down = clamp((t - at + DEPLOY.fall) / DEPLOY.fall, 0, 1) ** 2;
      const pull = ease((t - DEPLOY.stow) / 6);
      const lift = DEPLOY.raised * Math.max(1 - down, pull);
      const back = this.side(actor.yaw, Math.sign(x) * 2.2, z * 0.12);
      const hip = new Vector3(actor.at.x + back[0], actor.at.y + DEPLOY.hip, actor.at.z + back[2]);
      const collar = spot.clone().setY(spot.y + DEPLOY.collar + 0.5 * lift);
      collar.lerpVectors(hip, collar, out);
      const way = collar.clone().sub(hip);
      this.props.put("arm", hip, poised(way, UP), out, way.length(), out);
      const face = new Quaternion().setFromAxisAngle(UP, actor.yaw);
      this.props.put("collar", collar, face, out);
      const foot = collar.clone();
      foot.y = mix(collar.y, spot.y - PILE.deep + lift, out);
      this.props.put(
        "pile",
        foot,
        face,
        PILE.thick * out,
        (PILE.long / (top + 1)) * out,
        PILE.thick * out,
      );
    });
  }

  private furrows(): void {
    const seen = clamp((90 - (this.beat - this.slid)) / 30, 0, 1);
    if (seen <= 0) return;
    for (const groove of this.grooves)
      if (groove.length > 1)
        this.kit.trails.add(
          groove.map(({ x, y, z }) => ({ x, y: y + 0.32, z })),
          (u) => 1.5 * Math.sin(Math.min(1, u * 1.2 + 0.1) * Math.PI) ** 0.4 + 0.2,
          GROOVE,
          (u) => 0.9 * seen * Math.min(1, u * 5),
        );
  }

  private muzzles(s: Scene, alpha: number): void {
    const { kit } = this;
    const tip = (gun: Gun, z: number): Vector3 => s.actor.point(gun, [0, 0, z]);
    for (const { gun, born, giant } of this.flashes) {
      const t = (this.beat - born + alpha - 1) / (giant ? FLASH.giant : FLASH.life);
      const k = (giant ? 2.4 : 1) * (1 - 0.5 * t);
      const at = tip(gun, 0);
      const dir = at.clone().sub(tip(gun, -4)).normalize();
      const across = new Vector3().crossVectors(UP, dir).normalize();
      const jet = (way: Vector3, long: number, wide: number): void =>
        kit.beams.put(
          xyz(at),
          xyz(at.clone().addScaledVector(way, long * k * (0.5 + 0.9 * t))),
          wide * k * (1 - 0.7 * t),
          giant ? FIRE : EMBER,
          SHAFT.fire,
          1 - t * t,
          born * 0.37 + long,
        );
      jet(dir, 17, 1.9);
      for (const side of [1, -1])
        jet(dir.clone().multiplyScalar(0.35).addScaledVector(across, side).normalize(), 8, 1.1);
    }
    if (this.heat < 0.05) return;
    for (const gun of ["cannonL", "cannonR"] as const)
      kit.beams.put(
        xyz(tip(gun, -4.6)),
        xyz(tip(gun, 0.1)),
        0.9,
        [3.4 * this.heat, 0.9 * this.heat ** 2, 0.12 * this.heat ** 2],
        SHAFT.blade,
        0.55 * this.heat,
        gun.length,
      );
  }

  private flying(s: Scene, r: Round, alpha: number): void {
    const { kit } = this;
    const { prev, now, off, dir, age, id } = r.flight;
    const t = age + alpha - 1;
    const left = this.giants.get(r);
    const giant = left !== undefined;
    const size = giant ? mix(GIANT.small, GIANT.size, ease(t / GIANT.grown)) : ROUND.size;
    const at = new Vector3().lerpVectors(prev, now, alpha).add(off);
    if (giant) {
      const apart = left * GIANT.apart * ease(t / 14);
      at.x += dir.z * apart;
      at.z -= dir.x * apart;
    }
    const butt = at.clone().addScaledVector(dir, -size * SHELL_LONG * 0.55);
    this.props.put("shell", butt, poised(dir, UP), size);
    const long = Math.min(giant ? GIANT.streak : ROUND.streak, t * 7);
    const bright = giant ? 1 : STEADY.wake;
    const back = (u: number): Vector3 => butt.clone().addScaledVector(dir, -u * long);
    kit.beams.put(
      xyz(butt.clone().addScaledVector(dir, size)),
      xyz(back(1)),
      size * 1.25,
      kit.sides.tone(s.f.team, 1.5 * bright, 0.15),
      SHAFT.flame,
      1,
      id * 0.137,
    );
    const across = new Vector3().crossVectors(UP, dir).normalize();
    kit.loop(
      xyz(butt.clone().addScaledVector(dir, size * 1.2)),
      xyz(across),
      xyz(new Vector3().crossVectors(dir, across)),
      size * 1.3,
      0.18 + size * 0.14,
      kit.sides.tone(s.f.team, 2.4, 0.2),
      0.95,
    );
    if (giant) kit.beams.put(xyz(butt), xyz(back(0.8)), size * 0.8, FIRE, SHAFT.fire, 1, id * 0.31);
    kit.trails.add(
      [0, 0.6, 1.5].map(back),
      (u) => size * 1.3 * (1 - u) + 0.08,
      kit.sides.tone(s.f.team, 1.8 * bright, 0.3),
      (u) => 0.8 * (1 - u) ** 1.3,
    );
  }

  override clear(): void {
    this.flashes = [];
    this.giants.clear();
    this.grooves = STAKES.map(() => []);
    this.scraps.clear();
    this.cracks.clear();
    this.dust.clear();
    this.run = -1;
    this.heat = 0;
    this.slid = this.doomed = this.ablaze = -999;
  }
}
