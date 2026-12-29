import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { actOf, fired, type Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import {
  aimedAt,
  bySlot,
  groundAt,
  spec,
  type Fighter,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { actionsOf, type Look, type ShotSpec } from "#/tuning/index.ts";
import { center, gain, xyz } from "#/vec.ts";
import { blare, blares } from "./blare.ts";
import { GLOW } from "./glows.ts";
import { ASH, STEAM, type Kit } from "./kit.ts";
import { breeches, holed, muzzlesOf } from "./muzzles.ts";
import { massive } from "./omen.ts";
import { BOOK } from "./plume.ts";
import { splash } from "./pools.ts";
import { pound } from "./pulse.ts";
import { crack } from "./ray.ts";
import { CASE } from "./shards.ts";
import { frameOf } from "./torrent.ts";
import type { Volleys } from "./volleys.ts";

const QUIET = new Set<Look>([
  "drone",
  "wall",
  "mine",
  "lens",
  "float",
  "dart",
  "fog",
  "barnacle",
  "pool",
  "net",
]);

const BLAZE = new Set<Look>([
  "shell",
  "bolt",
  "lob",
  "missile",
  "flare",
  "torpedo",
  "boat",
  "claw",
]);

const THROWN = new Set<Look>([
  "needle",
  "spear",
  "hook",
  "blade",
  "fin",
  "stone",
  "buoy",
  "lamp",
  "star",
  "wave",
]);

const NTH = 3;
const SPENT = 0.24;

const BORE: Partial<Record<Look, number>> = {
  laser: 2.4,
  lance: 1.9,
  ray: 1.5,
  bolt: 1.6,
  tracer: 0.6,
  missile: 0.8,
  claw: 1.5,
  lob: 1.4,
  lamp: 1.5,
  boat: 1.5,
  star: 1.6,
};

const ASTRAY = 9;

interface Muzzle {
  p: V;
  way: V;
  big: number;
  team: number;
  lamp: boolean;
}

const ahead = (p: V, way: V, k: number): V => [
  p[0] + way[0] * k,
  p[1] + way[1] * k,
  p[2] + way[2] * k,
];

export class Gunfire {
  private readonly kit: Kit;
  private readonly volleys: Volleys;
  private readonly counter = new Map<number, number>();
  private readonly filled = new Map<number, number>();

  constructor(kit: Kit, volleys: Volleys) {
    this.kit = kit;
    this.volleys = volleys;
  }

  fire(w: World, e: SimEvent, f: Fighter | undefined, actor: Actor | undefined): void {
    const { kit } = this;
    const [source, look] = e.s.split("|") as [string, Look];
    const shot = w.shots.find((s) => s.id === e.b);
    const n = this.counter.get(e.a) ?? 0;
    this.counter.set(e.a, n + 1);
    const team = f?.team ?? shot?.team ?? 0;
    const at = new Vector3(e.x, e.y, e.z);
    const own = !!f && fired(e, f);
    const afar = !own && !!actor?.motion.floats?.away;
    const pos =
      f && actor && (own || afar)
        ? this.outlet(w, f, actor, source, {
            at,
            spec: shot?.spec,
            far: own ? Infinity : ASTRAY,
            n,
          })
        : at.clone();
    if (shot) this.volleys.launch(shot, pos.clone().sub(at));
    if (e.v && f && actor) {
      for (const m of ["gun", "gunL"])
        if (actor.rig.model.muzzles[m])
          kit.glows.add(GLOW.star, {
            at: xyz(actor.point(m)),
            size: 2.6,
            color: kit.sides.tone(team, 3, 0.2),
            life: 6,
          });
      const g = groundAt(w.stage, e.x, e.z, (bySlot(w, aimedAt(f))?.y ?? 0) + 6);
      for (let i = 0; i < 2; i++)
        kit.marks.ring({
          at: [e.x, g, e.z],
          size: 9 - i * 4,
          grow: -0.12,
          color: kit.sides.tone(team, 1.2),
          alpha: 0.95,
          life: 26,
          spin: 0.02,
          hold: 0.95,
        });
      return;
    }
    if (look === "pulse" && shot) return pound(kit, w.stage, shot);
    if (look === "pool" && shot)
      splash(kit, w, shot.x, shot.z, shot.y, shot.spec.radius / 16, team);
    if (QUIET.has(look)) return;
    if (blares(source) && f && actor && shot)
      return blare(
        kit,
        f,
        actor,
        xyz(pos),
        xyz(new Vector3(shot.vx, shot.vy, shot.vz).normalize()),
      );
    const volley = w.events.filter((q) => q.t === "shoot" && q.a === e.a && q.v === 0);
    const big =
      ((BORE[look] ?? 1) *
        (look === "lance" && shot ? Math.max(1, shot.spec.radius / 1.5) ** 0.7 : 1)) /
      volley.length ** 0.3;
    const lead = volley[0] === e ? 1 : 0;
    const p = xyz(pos);
    const way: V = shot
      ? xyz(new Vector3(shot.vx, shot.vy, shot.vz).normalize())
      : f
        ? [Math.sin(f.yaw), 0, Math.cos(f.yaw)]
        : [0, 1, 0];
    if (look === "surf")
      return kit.spume(p, 8, {
        stage: w.stage,
        way: [way[0], 0.5, way[2]],
        speed: 1.3,
        size: 1.7,
        life: 28,
      });
    const jab = own && !!f?.action && !!actOf(f.action.id, f.action.weapon).jab;
    const mouths = muzzlesOf(source)?.length ?? 1;
    const shone = { p, way, big, team, lamp: lead > 0 && !jab };
    if (look === "tracer") {
      this.spat(shone, n % NTH ? 0.72 : 1.15);
      if (own) this.casing(w, f, p, way);
    } else if (BLAZE.has(look)) this.blazed(w, shone);
    else if (look === "ray") return crack(kit, w.stage, p, way, team, own && f.grounded === 1);
    else if (THROWN.has(look)) this.flung(shone);
    else this.beamed(shone);
    if (jab && volley.indexOf(e) < mouths)
      this.muzzled(
        w,
        p,
        way,
        big *
          Math.max(1, volley.length / mouths) ** 0.3 *
          (f!.moveFrame > f!.action!.start + 1 ? 0.6 : 1),
        team,
        BLAZE.has(look) || look === "tracer",
      );
    if (own && big > 1.2 && f.y - groundAt(w.stage, f.x, f.z, f.y) < 2)
      kit.skirt([f.x, f.y, f.z], 6 + 5 * big, {
        stage: w.stage,
        from: 3,
        tall: 2.2,
        alpha: 0.55,
        life: 34,
      });
    if (big > 1.2) kit.quake(at.x, at.y, at.z, 0.35 * big, e.a);
  }

  private spat({ p, way, team, lamp }: Muzzle, hot: number): void {
    const { kit } = this;
    const tip = ahead(p, way, 0.8);
    if (lamp) kit.lamps.flash(tip, [1, 0.66, 0.36], 150 * hot, 4);
    kit.glows.add(GLOW.star, {
      at: tip,
      size: 3.2 * hot,
      color: [8, 5.6, 2.6],
      life: 3,
      hold: 0.55,
      front: 2,
    });
    kit.glows.add(GLOW.streak, {
      at: ahead(p, way, 4.6 * hot),
      vel: gain(way, 0.5),
      size: 0.75 * hot,
      color: [6.5, 3.6, 1.1],
      life: 4,
      stretch: 4.2 * hot,
      hold: 0.7,
    });
    kit.glows.add(GLOW.orb, {
      at: tip,
      size: 1.9 * hot,
      color: kit.sides.tone(team, 2.2, 0.2),
      life: 4,
      alpha: 0.7,
      hold: 0.5,
    });
    kit.sparks(tip, 2, 2.6, { way, spread: 0.16, life: 7, size: 0.16, stretch: 2.6 });
  }

  private blazed(w: World, { p, way, big, lamp }: Muzzle): void {
    const { kit } = this;
    if (lamp) kit.lamps.flash(p, [1, 0.6, 0.3], 300 * big * big, 6);
    kit.glows.add(GLOW.star, { at: p, size: 2.7 * big, color: [8, 5.6, 2.8], life: 4, hold: 0.5 });
    kit.clouds.add({
      at: ahead(p, way, 0.8 * big),
      book: BOOK.blast,
      size: 1.25 * big,
      life: 13,
      to: 40,
      tint: ASH,
      alpha: 0.85,
      fire: 1.25,
      vel: gain(way, 0.6 * big),
      drag: 0.82,
      tilt: 3,
      rush: 1.4,
    });
    const lit = kit.lit(w.stage, ...p);
    const [side] = frameOf(way);
    for (const s of [-1, 1])
      for (let i = 0; i < Math.round(1.6 * big); i++) {
        const v = kit.r(1.25, 0.6) * s * big ** 0.5;
        kit.clouds.add({
          at: p,
          size: kit.r(1.1, 0.7) * big,
          grow: 0.07,
          life: kit.r(38, 26),
          tint: [0.5, 0.46, 0.42],
          alpha: 0.6,
          vel: [side[0] * v + way[0] * 0.25, kit.r(0.16, 0.02), side[2] * v + way[2] * 0.25],
          drag: 0.82,
          lit,
          from: 3,
          lift: 0.002,
        });
      }
    kit.sparks(p, Math.round(5 * big), 1.5, { way, spread: 0.45, life: 12, size: 0.1 });
  }

  private beamed({ p, way, big, team, lamp }: Muzzle): void {
    const { kit } = this;
    const { glows, sides } = kit;
    if (lamp) kit.lamps.flash(p, sides.rgb(team), 190 * big * big, 6);
    glows.add(GLOW.star, {
      at: p,
      size: 2.1 * big,
      color: sides.tone(team, 5, 0.55),
      life: 4,
      hold: 0.4,
    });
    glows.add(GLOW.streak, {
      at: ahead(p, way, 7 * big),
      vel: gain(way, 0.5),
      size: 0.8 * big,
      color: sides.tone(team, 3.4, 0.5),
      life: 5,
      stretch: 6.4 * big,
      hold: 0.8,
    });
    for (let i = 0; i < (big > 1.4 ? 2 : 1); i++)
      glows.add(GLOW.disc, {
        at: ahead(p, way, 0.9 + 2.4 * i),
        normal: way,
        size: (1.2 - 0.4 * i) * big,
        grow: (0.62 - 0.2 * i) * big,
        color: sides.tone(team, 1.6, 0.2),
        alpha: 0.95,
        life: 9 + 3 * i,
        spin: 0,
        hold: 0.75,
      });
  }

  private flung({ p, way, big, team }: Muzzle): void {
    const { kit } = this;
    const [side, up] = frameOf(way);
    kit.glows.add(GLOW.disc, {
      at: p,
      normal: way,
      size: 1.3 * big,
      grow: 0.42 * big,
      color: kit.sides.tone(team, 1.3, 0.55),
      alpha: 0.6,
      life: 9,
      spin: 0,
      hold: 0.6,
    });
    for (let i = 0; i < 5; i++) {
      const [a, r] = [kit.r(Math.PI), kit.r(1.7, 0.9) * big];
      const [c, q] = [Math.cos(a) * r, Math.sin(a) * r];
      kit.glows.add(GLOW.streak, {
        at: [
          p[0] + side[0] * c + up[0] * q,
          p[1] + side[1] * c + up[1] * q,
          p[2] + side[2] * c + up[2] * q,
        ],
        vel: gain(way, kit.r(1.5, 0.9)),
        size: 0.1,
        color: [1.7, 1.68, 1.6],
        alpha: 0.7,
        life: kit.r(12, 8),
        drag: 0.9,
        stretch: 2.6,
        hold: 0.6,
      });
    }
  }

  private outlet(
    w: World,
    f: Fighter,
    actor: Actor,
    source: string,
    { at, spec, far, n }: { at: Vector3; spec: ShotSpec | undefined; far: number; n: number },
  ): Vector3 {
    const holes = (muzzlesOf(source) ?? []).filter((q) => holed(actor, q));
    if (!holes.length) return at.clone();
    actor.place(w, f, 1);
    const spots = holes.map((q) => actor.point(q).clone());
    if (spec && massive(spec)) return new Vector3(...center(spots.map(xyz)));
    const gaps = spots.map((q) => q.distanceTo(at));
    const near = Math.min(...gaps);
    const close = spots.filter((_, i) => gaps[i]! < near + 1.5);
    return near < far ? close[n % close.length]! : at.clone();
  }

  holdBeams(w: World, actors: readonly Actor[]): void {
    for (const s of w.shots) {
      const f = s.spec.kind === "laser" && !s.dead ? bySlot(w, s.owner) : undefined;
      const actor =
        f && f.action?.id === s.source ? actors.find((a) => a.slot === s.owner) : undefined;
      if (!f || !actor) continue;
      const at = new Vector3(s.x, s.y, s.z);
      this.volleys.hold(
        s.id,
        this.outlet(w, f, actor, s.source, { at, spec: s.spec, far: ASTRAY, n: 0 }).sub(at),
      );
    }
  }

  private casing(w: World, f: Fighter, p: V, way: V): void {
    const { kit } = this;
    const flat = Math.hypot(way[0], way[2]) || 1;
    const [ox, oz] = [way[2] / flat, -way[0] / flat];
    const side = (p[0] - f.x) * ox + (p[2] - f.z) * oz > 0 ? 1 : -1;
    const at: V = [
      p[0] - way[0] * 4 + ox * side * 0.7,
      p[1] - way[1] * 4 + 0.4,
      p[2] - way[2] * 4 + oz * side * 0.7,
    ];
    const out = kit.r(0.5, 0.26) * side;
    kit.shards.add({
      at,
      vel: [
        f.vx * 0.7 + ox * out - way[0] * 0.12,
        f.vy * 0.7 + kit.r(0.66, 0.42),
        f.vz * 0.7 + oz * out - way[2] * 0.12,
      ],
      size: 0.34,
      color: [0.95, 0.6, 0.2],
      life: kit.r(80, 56),
      floor: groundAt(w.stage, at[0], at[2], f.y + 3),
      kind: CASE,
    });
  }

  refill(w: World, f: Fighter, a: Actor): void {
    const { kit } = this;
    const def = f.loading ? actionsOf(spec(f))[f.loading - 1] : undefined;
    const now = def?.ammo ? f.reload[f.loading - 1]! / def.ammo.reload : 0;
    const was = this.filled.get(f.slot) ?? 0;
    this.filled.set(f.slot, now);
    if (!def || was >= SPENT || now < SPENT) return;
    for (const { at, way } of breeches(w, f, a, def.id)) {
      for (let i = 0; i < 2; i++)
        this.casing(w, f, [at[0] + way[0] * 4, at[1] + way[1] * 4, at[2] + way[2] * 4], way);
      for (let i = 0; i < 4; i++)
        kit.clouds.add({
          at,
          vel: [
            f.vx * 0.8 - way[0] * kit.r(0.5, 0.2) + kit.r(0.1),
            f.vy * 0.8 + kit.r(0.3, 0.1),
            f.vz * 0.8 - way[2] * kit.r(0.5, 0.2) + kit.r(0.1),
          ],
          size: kit.r(1, 0.6),
          grow: 0.05,
          life: kit.r(34, 24),
          tint: STEAM,
          alpha: 0.55,
          drag: 0.9,
          from: 2,
          lift: 0.003,
        });
    }
  }

  rammed(w: World, f: Fighter, a: Actor, id: string): void {
    const { kit } = this;
    for (const { at } of breeches(w, f, a, id)) {
      kit.glows.add(GLOW.star, {
        at,
        size: 4.4,
        color: [6, 4.6, 2.4],
        life: 5,
        hold: 0.4,
        front: 5,
      });
      kit.sparks(at, 7, 1.1, { life: 14, size: 0.11 });
    }
    a.motion.kick("chestX", 3.5);
  }

  private muzzled(w: World, p: V, way: V, big: number, team: number, hot: boolean): void {
    const { kit } = this;
    const { stage } = w;
    const k = clamp(big, 0.6, 1.8);
    const tone: V = hot ? [8, 5.4, 2.6] : kit.sides.tone(team, 5, 0.5);
    kit.glows.add(GLOW.star, { at: p, size: 6.8 * k, color: tone, life: 5, hold: 0.55, front: 5 });
    kit.glows.add(GLOW.disc, {
      at: p,
      normal: way,
      size: 2 * k,
      grow: 1.5 * k,
      color: hot ? [2.4, 1.9, 1.25] : kit.sides.tone(team, 1.6, 0.4),
      alpha: 0.8,
      life: 9,
      spin: 0,
      hold: 0.6,
    });
    for (const s of [-1, 1])
      for (let i = 0; i < Math.round(3 * k); i++) {
        const v = kit.r(1.5, 0.7) * s;
        kit.clouds.add({
          at: p,
          vel: [way[2] * v - way[0] * 0.25, kit.r(0.26, 0), -way[0] * v - way[2] * 0.25],
          size: kit.r(1.5, 0.9) * k,
          grow: 0.07,
          life: kit.r(32, 22),
          tint: [0.64, 0.58, 0.5],
          alpha: 0.5,
          drag: 0.84,
          from: 3,
        });
      }
    kit.sparks(p, Math.round(13 * k), 2.5, {
      way,
      spread: 0.32,
      life: 17,
      size: 0.16,
      stretch: 3.2,
      ...(hot ? {} : { color: tone }),
    });
    kit.lamps.flash(
      [p[0] - way[0] * 4, p[1] + 5, p[2] - way[2] * 4],
      hot ? [1, 0.66, 0.36] : kit.sides.rgb(team),
      (hot ? 520 : 170) * k ** 0.5,
      8,
    );
    const g = groundAt(stage, p[0], p[2], p[1]);
    if (p[1] - g < 14)
      kit.skirt([p[0], g, p[2]], 13 * k, { stage, tall: 2.6 * k, alpha: 0.55, life: 34 });
    kit.quake(p[0], p[1], p[2], 0.7 * k);
  }
}
