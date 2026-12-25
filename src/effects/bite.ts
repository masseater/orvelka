import type { V } from "#/render/index.ts";
import type { Look, Stage } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import { ASH, BEHIND, RUST, SOOT, type Kit } from "./kit.ts";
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

const along = (p: V, d: V, k: number): V => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const ember = (kit: Kit, at: V, k: number): void =>
  kit.glows.add(GLOW.orb, {
    at,
    size: 6.5 * Math.min(1, k) ** 0.8,
    color: [1.6, 0.55, 0.11],
    alpha: 0.75,
    life: 8,
    hold: 0.45,
    front: -BEHIND,
  });
const claim: Bite = (kit, { at, k, team }) => {
  const wide = k ** 0.6;
  const mine = kit.sides.tone(team, 1.2, 0.06);
  const front = -BEHIND;
  kit.glows.add(GLOW.orb, {
    at,
    size: 13 * wide,
    color: mine,
    alpha: 0.9,
    life: 7,
    hold: 0.95,
    front,
  });
  kit.glows.add(GLOW.star, {
    at,
    size: 12 * wide,
    color: [3.2, 2.9, 2.4],
    life: 4,
    hold: 0.9,
    front: front + 1,
  });
  kit.glows.add(GLOW.ring, {
    at,
    size: 5 * wide,
    grow: 2 * wide,
    color: mine,
    life: 9,
    spin: 0,
    hold: 0.95,
    front,
  });
  for (let n = Math.round(4 + 7 * k); n > 0; n--) {
    const d = kit.around();
    kit.glows.add(GLOW.streak, {
      at: along(at, d, 8 * wide),
      vel: along([0, 0, 0], d, 1.7 * wide),
      size: 0.42 * wide,
      color: kit.sides.tone(team, 1.5, 0.3),
      life: kit.r(10, 6),
      drag: 0.86,
      stretch: 2.2,
      hold: 0.95,
    });
  }
};

const scorch: Bite = (kit, { stage, at, way, k, floor, paint }) => {
  ember(kit, at, k);
  kit.clouds.add({
    at,
    book: BOOK.blast,
    size: 3.1 * k,
    life: 24,
    to: 56,
    tint: SOOT,
    alpha: 0.85,
    fire: 1.05,
    vel: [-way[0] * 0.1, 0.05, -way[2] * 0.1],
    tilt: 3,
    rush: 1.7,
  });
  kit.puffs(at, 2, { stage, size: 2 * k, speed: 0.16, alpha: 0.5, life: 34, tint: ASH, up: 0.07 });
  kit.debris(at, Math.round(4 * k), 0.7, floor, {
    ...(paint ? { paint } : {}),
    size: 0.42,
    hot: 0.8,
  });
};

const ripple: Bite = (kit, { stage, at, way, k, floor, team }) => {
  const [side, up] = frameOf(way);
  const lit = kit.lit(stage, at[0], at[1], at[2]);
  for (const n of [0, 1, 2])
    kit.glows.add(GLOW.ring, {
      at: along(at, way, n * 1.6),
      normal: way,
      size: (2.4 + 1.3 * n) * k,
      grow: (1.35 - 0.3 * n) * k,
      color: kit.sides.tone(team, 1.35, 0.12),
      life: 10 + 4 * n,
      delay: n * 2,
      spin: 0,
      hold: 0.95,
    });
  for (let i = 0; i < 9; i++) {
    const a = ((i + kit.r(0.5)) / 9) * Math.PI * 2;
    const out = along(along([0, 0, 0], side, Math.cos(a)), up, Math.sin(a));
    const v = kit.r(1.1, 0.7) * k;
    kit.clouds.add({
      at: along(at, out, 2),
      vel: [out[0] * v + way[0] * 0.5, out[1] * v, out[2] * v + way[2] * 0.5],
      size: kit.r(1.7, 1) * k,
      grow: 0.08,
      life: kit.r(32, 20),
      tint: kit.dust,
      alpha: 0.5,
      drag: 0.85,
      from: 4,
      lit,
      rush: 1.3,
    });
  }
  kit.debris(at, Math.round(3 * k), 0.8, floor, { size: 0.36, way: [way[0], 0.6, way[2]] });
};

const pierce: Bite = (kit, { stage, at, way, k, floor, team, paint }) => {
  const long = 9 * k;
  const dart = {
    at: along(at, way, long),
    vel: along([0, 0, 0], way, 0.4),
    life: 7,
    drag: 0.9,
    stretch: long / 0.4,
  };
  kit.glows.add(GLOW.streak, {
    ...dart,
    size: 1.5 * k,
    color: kit.sides.tone(team, 1.3, 0.1),
    hold: 0.95,
  });
  kit.glows.add(GLOW.streak, { ...dart, size: 0.6 * k, color: [5, 4.7, 4.1], hold: 0.9 });
  kit.sparks(at, Math.round(12 * k), 2.6, {
    way: [way[0], way[1] + 0.12, way[2]],
    spread: 0.42,
    size: 0.17,
    life: 22,
    stretch: 3.2,
    floor,
  });
  kit.debris(at, Math.round(4 * k), 0.85, floor, {
    ...(paint ? { paint } : {}),
    size: 0.45,
    hot: 0.6,
    way: [way[0] * 0.9, 0.7, way[2] * 0.9],
  });
  kit.puffs(at, 2, {
    stage,
    size: 1.7 * k,
    speed: 0.2,
    alpha: 0.42,
    life: 26,
    tint: ASH,
    up: 0.06,
  });
};

const drench: Bite = (kit, { stage, at, way, k }) => {
  kit.spume(at, Math.round(9 * k), {
    stage,
    way: [way[0], 0.7, way[2]],
    speed: 1.35,
    size: 2,
    spread: 0.7,
    life: 30,
  });
};

const batter: Bite = (kit, { stage, at, way, k, floor, paint }) => {
  kit.glows.add(GLOW.ring, {
    at,
    size: 2.2 * k,
    grow: 1.5 * k,
    color: [2.2, 2, 1.7],
    life: 8,
    spin: 0,
    alpha: 0.8,
    hold: 0.7,
    front: -BEHIND,
  });
  kit.puffs(at, 6, {
    stage,
    size: 1.9 * k,
    speed: 0.5,
    alpha: 0.55,
    life: 30,
    up: 0.08,
    ring: 1.4,
  });
  kit.debris(at, Math.round(5 * k), 0.8, floor, {
    paint: paint ?? RUST,
    size: 0.5,
    way: [way[0] * 0.6, 0.8, way[2] * 0.6],
  });
};

const BITES: Partial<Record<Look, Bite>> = {
  wave: ripple,
  pulse: ripple,
  needle: pierce,
  spear: pierce,
  hook: pierce,
  blade: pierce,
  claw: pierce,
  net: pierce,
  fin: pierce,
  barnacle: pierce,
  surf: drench,
  stone: batter,
  buoy: batter,
};

export function bite(kit: Kit, look: Look, o: Wound): void {
  claim(kit, o);
  (BITES[look] ?? scorch)(kit, o);
}
