import { clamp } from "#/math.ts";
import type { Actor } from "#/motion/index.ts";
import { lin, type V } from "#/render/index.ts";
import {
  armored,
  bySlot,
  groundAt,
  heartOf,
  isStray,
  stageOf,
  weigh,
  type Fighter,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { CARDS, bladed, isMelee } from "#/tuning/index.ts";
import { gain } from "#/vec.ts";
import { bite } from "./bite.ts";
import { GLOW } from "./glows.ts";
import { ASH, BEHIND, SPARK, type Kit } from "./kit.ts";
import { PAINT } from "./ruin.ts";
import { skim } from "./skim.ts";

const ARMOUR: V = [1.6, 0.98, 0.2];

const SLATE: V = lin(0x33415a);

export const BOULDER = 4;

const pierced = (f: Fighter): boolean => ["through", "over"].includes(stageOf(f)?.path?.way ?? "");

const GLANCE = 0.35;

const HEAVE = 1.7;

const GRAND = 110;
const HEAVY_RING = [2.3, 8] as const;
const GRAND_RINGS = [HEAVY_RING, [3.6, 12]] as const;

const SKIN = 3.4;
const LIMBS = 6.5;

const boulder = (id: string): boolean => {
  const def = CARDS.get(id)?.def;
  return (
    !!def &&
    !isMelee(def) &&
    !!def.spawns?.some(({ shot }) => shot.look === "stone" && shot.radius > BOULDER)
  );
};

const skin = (f: Fighter, [x, y, z]: V, tall = SKIN): V => {
  const k = Math.min(1, SKIN / Math.max(0.01, Math.hypot(x - f.x, z - f.z)));
  const heart = f.y + heartOf(f);
  return [f.x + (x - f.x) * k, clamp(y, heart - tall, heart + tall), f.z + (z - f.z) * k];
};

export function hurt(kit: Kit, w: World, e: SimEvent, actors: readonly Actor[]): void {
  const { stage } = w;
  const f = bySlot(w, e.a);
  const actor = actors.find((a) => a.slot === e.a);
  const by = bySlot(w, e.b);
  const striker = actors.find((q) => q.slot === e.b);
  const { might, heft, shot } = weigh(w, e);
  const melee = bladed(e.s) && !shot;
  const heavy = heft === "heavy";
  const k = isStray(w, e) ? GLANCE : clamp(might / 75, 0.5, 1.5);
  const at: [number, number, number] = [e.x, e.y, e.z];
  const paint = actor ? PAINT[actor.rig.model.id] : undefined;
  const floor = f ? groundAt(stage, f.x, f.z, f.y + 3) : -999;
  const [dx, dz] = by ? [e.x - by.x, e.z - by.z] : [0, 1];
  const l = Math.hypot(dx, dz) || 1;
  const [nx, nz] = [dx / l, dz / l];
  const touch = melee ? striker?.touch(at) : null;
  if (touch) at.splice(0, 3, ...(f ? skin(f, touch, LIMBS) : touch));
  else if (melee && by) {
    at[0] -= nx * 2.4;
    at[2] -= nz * 2.4;
  } else if (f) at.splice(0, 3, ...skin(f, at));
  kit.lamps.flash(
    [at[0] - nx * 5, at[1] + 3, at[2] - nz * 5],
    [1, 0.72, 0.42],
    (melee ? 240 : 200) * Math.min(1, k) ** 0.6,
    5,
  );
  kit.glows.add(GLOW.star, {
    at,
    size: (melee ? 7.4 : 5.4) * Math.min(1, k) ** 0.7,
    color: [7, 5.7, 3.6],
    life: 3,
    hold: melee ? 0.3 : 0.7,
    front: melee ? 16 : 7,
  });
  kit.sparks(at, Math.round((melee ? 16 : 12) * k), melee ? 2.2 : 1.6, {
    life: 22,
    size: 0.15,
    floor,
  });
  if (heavy) clinch(kit, at, k, floor, might >= GRAND);
  if (melee && by) {
    const cut = cutOf(striker, nx, nz);
    const [cx, cy, cz] = cut;
    const n = Math.hypot(cx, cy, cz) || 1;
    kit.glows.add(GLOW.orb, {
      at,
      size: 8 * Math.min(1, k) ** 0.8,
      color: [1.6, 0.55, 0.11],
      alpha: 0.75,
      life: 5,
      hold: 0.45,
      front: -BEHIND,
    });
    kit.glows.add(GLOW.streak, {
      at: [at[0] + (cx / n) * 9 * k, at[1] + (cy / n) * 9 * k, at[2] + (cz / n) * 9 * k],
      vel: [(cx / n) * 0.9 * k, (cy / n) * 0.9 * k, (cz / n) * 0.9 * k],
      size: 0.75 * k,
      color: [9, 8, 6],
      life: 7,
      drag: 0.8,
      stretch: 11,
    });
    kit.sparks(at, Math.round(18 * k), 2.9, {
      way: [cx / n, cy / n + 0.12, cz / n],
      spread: 0.36,
      size: 0.2,
      life: 24,
      stretch: 3.4,
      floor,
    });
    kit.debris(at, k > 0.9 ? 6 : 4, 0.85, floor, {
      ...(paint ? { paint } : {}),
      size: 0.55,
      hot: 1,
      way: [(cx / n) * 0.9, 0.8, (cz / n) * 0.9],
      smoky: k > 1 ? 1 : 0,
    });
    kit.puffs(at, 2, {
      stage,
      size: 2.2 * k,
      speed: 0.2,
      alpha: 0.45,
      life: 26,
      tint: ASH,
      up: 0.06,
    });
    if (f && k > 0.95 && f.y - floor < 9)
      kit.skirt([f.x, floor, f.z], 14 * k, { stage, tall: 2.7 * k, alpha: 0.6, life: 34 });
  } else {
    bite(kit, shot?.look ?? "beam", {
      stage,
      at,
      way: [nx, 0, nz],
      k,
      floor,
      team: by?.team ?? 0,
      paint,
    });
    if (boulder(e.s)) {
      kit.debris(at, 14, 1.25, floor, {
        paint: SLATE,
        size: 1.15,
        way: [-nx * 0.5, 0.8, -nz * 0.5],
      });
      kit.puffs(at, 7, { stage, size: 3, speed: 0.75, alpha: 0.6, life: 46, up: 0.1, ring: 2 });
      if (e.y - floor < 14)
        kit.skirt([e.x, floor, e.z], 22, { stage, from: 3, tall: 4.4, alpha: 0.75, life: 44 });
      kit.quake(e.x, e.y, e.z, 1.3);
    }
  }
  if (f && armored(f)) {
    kit.glows.add(GLOW.ring, {
      at,
      size: 2.6,
      grow: 1.3,
      color: ARMOUR,
      life: 12,
      spin: 0,
      hold: 0.95,
      front: 6,
    });
    kit.sparks(at, 14, 2.6, {
      color: gain(ARMOUR, 4),
      way: [-nx, 0.4, -nz],
      spread: 0.9,
      life: 20,
      size: 0.2,
      stretch: 3,
      floor,
    });
  }
  if (actor && by && f) {
    const [tx, tz] = [f.x - by.x, f.z - by.z];
    const far = Math.hypot(tx, tz) || 1;
    actor.hit(tx / far, tz / far, 0.7 * k, at);
    const { ahead, across } = actor.motion.blow;
    let lean = across;
    if (melee) {
      const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
      const cut = cutOf(striker, tx / far, tz / far);
      lean = Math.max(-1, Math.min(1, (cut[0] * c - cut[2] * s) * 1.5));
      striker?.motion.kick("chestY", -5 * lean);
      striker?.motion.kick("pitch", -2.4 * k);
      striker?.motion.kick("pz", -16 * k);
    }
    actor.motion.struck(ahead, lean, k, melee);
    actor.motion.kick("chestX", 7 * k * ahead);
    actor.motion.kick("headX", 9 * k);
    actor.motion.kick("chestY", -9 * k * lean);
    actor.motion.kick("roll", -4 * k * lean);
  }
  if (by && melee && pierced(by)) flash(kit, at, by);
  kit.quake(e.x, e.y, e.z, (melee ? 1.1 : 0.8) * k * (heavy ? HEAVE : 1), e.a);
  kit.quake(e.x, e.y, e.z, (melee ? 0.6 * k : 0.12) * (heavy ? HEAVE : 1), e.b);
}

export function cutOf(by: Actor | undefined, dx: number, dz: number): V {
  const rows = by?.blade;
  if (rows && rows.length > 8) {
    const p = rows[rows.length - 1]!.b;
    const q = rows[rows.length - 7]!.b;
    const v = [p[0] - q[0], p[1] - q[1], p[2] - q[2]] as const;
    const n = Math.hypot(...v);
    if (n > 0.5) return [v[0] / n + dx * 0.5, v[1] / n, v[2] / n + dz * 0.5];
  }
  return [dx, 0.25, dz];
}

export function clinch(kit: Kit, at: V, k: number, floor: number, grand: boolean): void {
  for (const [grow, life] of grand ? GRAND_RINGS : [HEAVY_RING])
    kit.glows.add(GLOW.ring, {
      at,
      size: 3 * k,
      grow: grow * k,
      color: [5, 3.4, 1.6],
      life,
      alpha: 0.75,
      spin: 0,
      hold: 0.6,
      front: 6,
    });
  kit.glows.add(GLOW.star, {
    at,
    size: (grand ? 22.5 : 15) * k ** 0.5,
    color: [3.6, 2.9, 1.8],
    life: 6,
    hold: 0.5,
    front: -BEHIND,
  });
  kit.sparks(at, Math.round(26 * k), 3.6, { life: 30, size: 0.21, stretch: 3, floor });
}

export function flash(kit: Kit, at: V, { vx, vy, vz, team }: Fighter): void {
  const v = Math.hypot(vx, vy, vz) || 1;
  const [x, y, z] = [vx / v, vy / v, vz / v];
  const line = (long: number, size: number, color: V, life: number, hold: number): void =>
    kit.glows.add(GLOW.streak, {
      at: [at[0] + x * long, at[1] + y * long, at[2] + z * long],
      vel: [x * 0.4, y * 0.4, z * 0.4],
      size,
      color,
      life,
      drag: 0.9,
      stretch: long / 0.4,
      hold,
      front: 6,
    });
  line(26, 0.95, kit.sides.tone(team, 1.3, 0.1), 12, 0.85);
  line(21, 0.3, [7, 6.6, 5.8], 9, 0.6);
}

export function parry(kit: Kit, e: SimEvent, team: number, clad: boolean, actor?: Actor): void {
  const at: V = [e.x, e.y, e.z];
  if (clad) {
    kit.glows.add(GLOW.star, {
      at,
      size: 6,
      color: [8, 5.6, 2.6],
      life: 5,
      hold: 0.5,
      front: 4,
    });
    kit.sparks(at, 14, 1.7, { life: 18, size: 0.13 });
    kit.lamps.flash(at, [1, 0.72, 0.4], 420, 6);
    kit.quake(e.x, e.y, e.z, 0.25, e.a);
    return;
  }
  kit.glows.add(GLOW.ring, {
    at,
    size: 2.4,
    grow: 1.1,
    color: kit.sides.tone(team, 2.6, 0.2),
    life: 11,
    spin: 0,
  });
  kit.glows.add(GLOW.star, { at, size: 5, color: kit.sides.tone(team, 5, 0.6), life: 6 });
  kit.sparks(at, 16, 1.9, { color: kit.sides.tone(team, 4, 0.4), size: 0.13, life: 18 });
  kit.lamps.flash(at, kit.sides.rgb(team), 700, 8);
  kit.quake(e.x, e.y, e.z, 0.5, e.a);
  actor?.motion.kick("pz", -13);
  actor?.motion.kick("chestX", -4);
}

export function clash(kit: Kit, e: SimEvent): void {
  const at: V = [e.x, e.y, e.z];
  kit.glows.add(GLOW.ring, {
    at,
    size: 2.4,
    grow: 1.1,
    color: [5, 5, 3],
    life: 9,
    alpha: 0.8,
    spin: 0,
  });
  kit.glows.add(GLOW.star, { at, size: 5.5, color: [9, 8, 5], life: 4 });
  kit.sparks(at, 22, 2.4, { color: SPARK, size: 0.17, life: 20 });
  kit.lamps.flash(at, [1, 0.9, 0.6], 1100, 8);
}

export function strikeWall(kit: Kit, w: World, e: SimEvent): void {
  const { stage } = w;
  const at: V = [e.x, e.y, e.z];
  if (e.v) {
    const heavy = w.shots.some(
      (s) => s.owner === e.b && s.spec.look === "stone" && s.spec.radius > BOULDER,
    );
    skim(kit, w, at, heavy ? 2.3 : 0.8);
    if (heavy)
      kit.debris(at, 7, 0.95, groundAt(stage, e.x, e.z, e.y + 2), {
        clod: 0.75,
        size: 0.5,
      });
    return;
  }
  kit.glows.add(GLOW.star, { at, size: 3.4, color: [7, 5, 2.8], life: 4 });
  if (kit.wet(at)) return skim(kit, w, at, 0.9);
  kit.sparks(at, 9, 1.3, { life: 16, size: 0.11 });
  kit.puffs(at, 4, { stage, size: 2, speed: 0.32, alpha: 0.6, life: 34, up: 0.08 });
  kit.debris(at, 2, 0.5, groundAt(stage, e.x, e.z, e.y + 2), { size: 0.35 });
}

export function fizzle(kit: Kit, { stage }: World, e: SimEvent): void {
  const at: V = [e.x, e.y, e.z];
  const g = groundAt(stage, e.x, e.z, e.y + 2);
  kit.debris(at, 18, 0.9, g, { size: 0.7 });
  kit.puffs(at, 9, { stage, size: 3.6, speed: 0.5, alpha: 0.65, life: 40 });
}
