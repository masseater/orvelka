import { clamp } from "#/math.ts";
import type { V } from "#/render/index.ts";
import { bySlot, groundAt, heartOf, weigh, type SimEvent, type World } from "#/sim/index.ts";
import { CARDS, isMelee, type Look, type Stage } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import { ASH, BEHIND, EMBER, RUST, SOOT, type Kit } from "./kit.ts";
import { BOOK } from "./plume.ts";
import { frameOf } from "./torrent.ts";

interface Wound {
  stage: Stage;
  at: V;
  way: V;
  k: number;
  floor: number;
  team: number;
  paint?: V | undefined;
}
type Bite = (kit: Kit, o: Wound) => void;

const REST: V = [0, 0, 0];
const FRONT = 5;
const GLINT: V = [5.2, 4.9, 4.3];
const CHALK: V = [1.7, 1.6, 1.42];
const SOLID = 0.6;
const DROPLET: V = [2.3, 2.35, 2.3];

const along = (p: V, d: V, k: number): V => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const spokes = (kit: Kit, way: V, n: number, wild = 0.35): V[] => {
  const [side, up] = frameOf(way);
  const from = kit.r(Math.PI);
  return Array.from({ length: n }, (_, i) => {
    const a = from + ((i + kit.r(wild)) / n) * Math.PI * 2;
    return along(along(REST, side, Math.cos(a)), up, Math.sin(a));
  });
};
const line = (kit: Kit, at: V, tail: V, size: number, color: V, life: number, front = 0): void =>
  kit.glows.add(GLOW.streak, {
    at,
    vel: along(REST, tail, -0.005),
    size,
    color,
    life,
    stretch: 100,
    hold: 0.9,
    front,
  });

const claim: Bite = (kit, { at, k, team }) =>
  kit.glows.add(GLOW.hoop, {
    at,
    size: 1.9 * k,
    grow: 0.45 * k,
    color: kit.sides.tone(team, 1.4, 0.1),
    life: 9,
    spin: 0,
    hold: 0.95,
    front: FRONT,
  });

const reek = (kit: Kit, at: V, k: number, waits: readonly number[]): void => {
  for (const delay of waits)
    kit.clouds.add({
      at: [at[0] + kit.r(0.5) * k, at[1] + 0.6 * k, at[2] + kit.r(0.5) * k],
      vel: [kit.r(0.04), 0.2, kit.r(0.04)],
      size: 0.8 * k,
      grow: 0.1 * k,
      life: 34,
      delay,
      tint: SOOT,
      alpha: 0.72,
      from: 5,
      drag: 0.97,
      lift: 0.002,
    });
};

const melt: Bite = (kit, { at, way, k, floor }) => {
  const spot = (size: number, color: V, life: number, alpha: number): void =>
    kit.glows.add(GLOW.orb, { at, size: size * k, color, life, alpha, hold: 0.7, front: FRONT });
  spot(3.4, [1.5, 0.22, 0.03], 26, 0.8);
  spot(2.6, [4.4, 1.5, 0.28], 15, 0.9);
  spot(1.7, [6.5, 5.4, 3.6], 7, 1);
  kit.sparks(at, Math.round(9 * k), 0.75, {
    way: [-way[0] * 0.7, 0.45, -way[2] * 0.7],
    spread: 0.8,
    color: EMBER,
    size: 0.3,
    life: 30,
    fall: 0.05,
    stretch: 1.3,
    floor,
  });
  reek(kit, at, k, [2, 7, 13]);
};

const scorch: Bite = (kit, { stage, at, way, k, floor, paint }) => {
  kit.glows.add(GLOW.orb, {
    at,
    size: 5 * k,
    color: [1.6, 0.55, 0.11],
    alpha: 0.75,
    life: 8,
    hold: 0.45,
    front: -BEHIND,
  });
  const ball = (from: V, size: number, delay: number): void =>
    kit.clouds.add({
      at: from,
      book: BOOK.blast,
      size,
      life: 26,
      to: 56,
      tint: SOOT,
      alpha: 0.88,
      fire: 1.1,
      vel: [-way[0] * 0.1, 0.06, -way[2] * 0.1],
      tilt: 3,
      rush: 1.7,
      delay,
    });
  ball(at, 3.2 * k, 0);
  if (k > 0.8)
    for (const [i, out] of spokes(kit, way, 3).entries())
      ball(along(at, out, 2.6 * k), kit.r(2.1, 1.5) * k, 1 + i);
  kit.debris(at, Math.round(5 * k), 0.75, floor, {
    ...(paint ? { paint } : {}),
    size: 0.45,
    hot: 0.9,
  });
  kit.puffs(at, 2, { stage, size: 2 * k, speed: 0.16, alpha: 0.5, life: 34, tint: ASH, up: 0.07 });
};

const ripple: Bite = (kit, { stage, at, way, k, floor, team }) => {
  const lit = kit.lit(stage, at[0], at[1], at[2]);
  for (const n of [0, 1, 2])
    kit.glows.add(GLOW.hoop, {
      at: along(at, way, n * 1.6 - 2),
      normal: way,
      size: 1.6 * k,
      grow: 1.7 * k,
      color: n === 1 ? DROPLET : kit.sides.tone(team, 1.5, 0.15),
      life: 13,
      delay: n * 4,
      spin: 0,
      hold: 0.95,
    });
  for (const out of spokes(kit, way, 10)) {
    const v = kit.r(1.1, 0.8) * k;
    kit.clouds.add({
      at: along(at, out, 3 * k),
      vel: along(along(REST, out, v), way, 0.3),
      size: kit.r(1.3, 0.8) * k,
      grow: 0.07,
      life: kit.r(28, 18),
      tint: kit.dust,
      alpha: 0.42,
      drag: 0.86,
      from: 6,
      lit,
      rush: 1.3,
    });
  }
  kit.debris(at, Math.round(3 * k), 0.8, floor, { size: 0.36, way: [way[0], 0.6, way[2]] });
};

const pierce: Bite = (kit, { at, way, k, floor, team, paint }) => {
  const [side, up] = frameOf(way);
  const lean = kit.r(0.35);
  const mast = along(along(REST, up, Math.cos(lean)), side, Math.sin(lean));
  const yard = along(along(REST, side, Math.cos(lean)), up, -Math.sin(lean));
  for (const s of [1, -1]) {
    line(kit, at, along(REST, mast, s * 11 * k), 0.3 * k, GLINT, 8, FRONT);
    line(kit, at, along(REST, yard, s * 5 * k), 0.26 * k, GLINT, 7, FRONT);
  }
  const out = along(at, way, 16 * k);
  line(kit, out, along(REST, way, -20 * k), 1.1 * k, kit.sides.tone(team, 1.4, 0.1), 10);
  line(kit, out, along(REST, way, -18 * k), 0.45 * k, GLINT, 8);
  for (const out of spokes(kit, way, Math.round(6 + 8 * k))) {
    const v = kit.r(3.2, 2.1) * k ** 0.5;
    kit.glows.add(GLOW.streak, {
      at: along(at, way, 3),
      vel: along(along(REST, way, v), out, v * kit.r(0.5, 0.2)),
      size: 0.2,
      color: [7, 4.6, 1.8],
      life: kit.r(20, 12),
      drag: 0.9,
      fall: 0.02,
      stretch: 3.6,
      floor,
      flown: true,
    });
  }
  kit.debris(at, Math.round(4 * k), 0.85, floor, {
    ...(paint ? { paint } : {}),
    size: 0.45,
    hot: 0.6,
    way: [way[0] * 0.9, 0.7, way[2] * 0.9],
  });
};

const drench: Bite = (kit, { stage, at, way, k }) => {
  kit.spume(at, Math.round(10 * k), {
    stage,
    way: [way[0] * 0.3, 1.1, way[2] * 0.3],
    speed: 1.5,
    size: 2.2,
    spread: 0.6,
    life: 34,
  });
  for (const out of spokes(kit, [0, 1, 0], 18)) {
    const v = kit.r(1.3, 0.8) * k ** 0.5;
    kit.glows.add(GLOW.streak, {
      at: along(at, out, 2),
      vel: along([0, v * 1.25, 0], out, v * 0.7),
      size: kit.r(0.42, 0.24),
      color: DROPLET,
      life: 34,
      fall: 0.06,
      drag: 0.98,
      stretch: 1.7,
      hold: 0.95,
      flown: true,
    });
  }
};

const batter: Bite = (kit, { stage, at, way, k, floor, paint }) => {
  kit.glows.add(GLOW.dent, {
    at,
    size: 5.6 * k,
    grow: 1.2 * k,
    color: CHALK,
    life: 10,
    spin: 0,
    hold: 0.95,
    front: k > SOLID ? -BEHIND : FRONT,
  });
  kit.puffs(at, 7, {
    stage,
    size: 1.7 * k,
    speed: 0.55,
    alpha: 0.55,
    life: 30,
    up: 0.08,
    ring: 1.6,
  });
  kit.debris(at, Math.round(8 * k), 0.9, floor, {
    paint: paint ?? RUST,
    size: 0.62,
    way: [way[0] * 0.6, 0.8, way[2] * 0.6],
  });
};

const BITES: Partial<Record<Look, Bite>> = {
  beam: melt,
  lance: melt,
  laser: melt,
  ray: melt,
  flare: melt,
  star: melt,
  lamp: melt,
  wave: ripple,
  pulse: ripple,
  needle: pierce,
  spear: pierce,
  hook: pierce,
  blade: pierce,
  fin: pierce,
  surf: drench,
  stone: batter,
  buoy: batter,
  net: batter,
  claw: batter,
  barnacle: batter,
};

const spreadOf = (k: number): number =>
  k < 1 ? 0.4 + 0.95 * clamp((k - 0.5) / 0.4, 0, 1) ** 1.4 : 1.35 + 1.1 * (k - 1);

export function bite(kit: Kit, look: Look, o: Wound): void {
  const heft = { ...o, k: spreadOf(o.k) };
  claim(kit, heft);
  (BITES[look] ?? scorch)(kit, heft);
}

const GRAND = 112;
const GIANT = 2.6;

export function engulf(kit: Kit, w: World, e: SimEvent): void {
  const [f, by, card] = [bySlot(w, e.a), bySlot(w, e.b), CARDS.get(e.s)];
  if (!f || !by || card?.weapon !== "super" || isMelee(card.def)) return;
  const { might, heft, shot } = weigh(w, e);
  const wide = 11 + 17 * clamp(might / GRAND, 0.1, 1);
  const at: V = [f.x, f.y + heartOf(f), f.z];
  const far = Math.hypot(f.x - by.x, f.z - by.z) || 1;
  const way: V = [(f.x - by.x) / far, 0, (f.z - by.z) / far];
  const front = -BEHIND;
  const hoop = (color: V, delay: number, k: number): void =>
    kit.glows.add(GLOW.hoop, {
      at,
      size: wide * 0.4 * k,
      grow: (wide * 1.8 * k) / 14,
      late: 2,
      color,
      life: 14,
      delay,
      spin: 0,
      hold: 0.95,
      front,
    });
  hoop(kit.sides.tone(by.team, 1.6, 0.12), 0, 1);
  if (heft === "heavy") {
    hoop(GLINT, 3, 0.8);
    kit.glows.add(GLOW.star, {
      at,
      size: wide,
      color: [4.2, 3.7, 3],
      life: 6,
      hold: 0.7,
      front,
    });
    const floor = groundAt(w.stage, f.x, f.z, f.y + 3);
    const wound = { stage: w.stage, at, way, k: GIANT, floor, team: by.team };
    (BITES[shot?.look ?? "beam"] ?? scorch)(kit, wound);
  }
  for (const out of spokes(kit, way, Math.round(wide * 0.6)))
    kit.glows.add(GLOW.streak, {
      at: along(at, out, wide * 0.45),
      vel: along(along(REST, out, wide * 0.1), way, wide * 0.05),
      size: 0.3 + 0.024 * wide,
      color: kit.sides.tone(by.team, 1.6, 0.3),
      life: kit.r(14, 9),
      drag: 0.88,
      stretch: 2.6,
      hold: 0.95,
      front,
    });
}
