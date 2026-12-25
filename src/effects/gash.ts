import type { Edge } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import { ASH, BEHIND, EMBER, RUST, SPARK, type Kit } from "./kit.ts";
import { FRONT, GLINT, REST, along, line, spokes } from "./lines.ts";

export type Bruise = Edge | "nick";

interface Gash {
  stage: Stage;
  at: V;
  cut: V;
  way: V;
  k: number;
  floor: number;
  heavy: boolean;
  low: boolean;
  paint: V;
}
type Mark = (kit: Kit, o: Gash) => void;

const AMBER: V = [2.4, 1.05, 0.26];

const OVER = 13;
const seam = (kit: Kit, at: V, way: V, long: number, size: number, life: number): void => {
  for (const s of [1, -1]) {
    line(kit, at, along(REST, way, s * long * 0.8), size * 2.8, AMBER, life * 0.7, OVER);
    line(kit, at, along(REST, way, s * long), size, GLINT, life, OVER);
  }
};

const star = (kit: Kit, at: V, size: number, life: number, front: number): void =>
  kit.glows.add(GLOW.star, { at, size, color: [7, 5.7, 3.6], life, hold: 0.4, front });

const shed = (kit: Kit, { at, k, floor, paint }: Gash, n: number, way: V, size: number): void =>
  kit.debris(at, Math.round(n * k), 0.9, floor, {
    paint,
    size,
    hot: 0.8,
    way,
    smoky: k > 1 ? 1 : 0,
  });

const slash: Mark = (kit, o) => {
  const { at, cut, k, floor, heavy } = o;
  star(kit, at, 4.2 * Math.min(1, k) ** 0.7, 3, 12);
  if (heavy) star(kit, at, 9 * k ** 0.5, 5, -BEHIND);
  seam(kit, at, cut, (heavy ? 29 : 18) * k, heavy ? 0.9 : 0.66, 12);
  kit.sparks(at, Math.round((heavy ? 34 : 20) * k), heavy ? 3.8 : 3, {
    way: [cut[0], cut[1] + 0.12, cut[2]],
    spread: 0.26,
    size: 0.2,
    life: 24,
    stretch: 3.8,
    floor,
  });
  shed(kit, o, 4, [cut[0] * 0.9, 0.8, cut[2] * 0.9], 0.5);
};

const thrust: Mark = (kit, o) => {
  const { at, way, k, floor, heavy } = o;
  const far = heavy ? 1.35 : 1;
  star(kit, at, 4.4 * Math.min(1, k) ** 0.7, 3, 12);
  line(kit, along(at, way, 20 * k * far), along(REST, way, -27 * k * far), 0.66, GLINT, 11, FRONT);
  line(kit, along(at, way, 17 * k * far), along(REST, way, -23 * k * far), 1.9, AMBER, 8, FRONT);
  for (const wait of heavy ? [0, 4] : [0])
    kit.glows.add(GLOW.hoop, {
      at: along(at, way, 7 + wait * 1.6),
      normal: way,
      size: 2.4 * k,
      grow: 1.9 * k * far,
      color: [2.7, 2.5, 2.1],
      life: 11,
      delay: wait,
      spin: 0,
      hold: 0.95,
    });
  for (const out of spokes(kit, way, Math.round((heavy ? 32 : 20) * k))) {
    const v = kit.r(3.9, 2.4) * k ** 0.5;
    kit.glows.add(GLOW.streak, {
      at: along(at, way, 4),
      vel: along(along(REST, way, v), out, v * kit.r(0.42, 0.1)),
      size: kit.r(0.36, 0.2),
      color: kit.r() > 0 ? EMBER : SPARK,
      life: kit.r(22, 12),
      drag: 0.91,
      fall: 0.02,
      stretch: 3.8,
      floor,
      flown: true,
    });
  }
  shed(kit, o, 4, [way[0] * 1.3, 0.6, way[2] * 1.3], 0.45);
};

const bash: Mark = (kit, o) => {
  const { stage, at, way, k, floor, heavy, low } = o;
  star(kit, at, 4.8 * Math.min(1, k) ** 0.7, 3, 12);
  kit.glows.add(GLOW.dent, {
    at,
    size: (heavy ? 7 : 5.4) * k,
    grow: 1.3 * k,
    color: [3.4, 2.7, 1.7],
    life: 9,
    spin: 0,
    hold: 0.95,
    front: -BEHIND,
  });
  kit.glows.add(GLOW.hoop, {
    at: along(at, way, 1.5),
    normal: way,
    size: 2.6 * k,
    grow: (heavy ? 2.9 : 1.9) * k,
    color: GLINT,
    life: 9,
    spin: 0,
    hold: 0.95,
  });
  kit.puffs(at, 6, {
    stage,
    size: 1.7 * k,
    speed: 0.6,
    alpha: 0.5,
    life: 28,
    tint: ASH,
    up: 0.07,
    ring: 1.8,
  });
  shed(kit, o, heavy ? 12 : 8, [way[0] * 1.1, 0.85, way[2] * 1.1], 0.74);
  if (low) kit.debris([at[0], floor + 0.5, at[2]], 8, 0.8 * k, floor, { clod: 1, size: 0.5 });
};

const nick: Mark = (kit, o) => {
  const { at, cut, k, floor, heavy } = o;
  if (heavy) {
    star(kit, at, 7 * k ** 0.5, 5, -BEHIND);
    return seam(kit, at, cut, 52 * k, 0.8, 13);
  }
  const lean = kit.r(0.5);
  star(kit, at, 3.2 * Math.min(1, k) ** 0.7, 3, 10);
  seam(kit, at, [cut[0], cut[1] + lean, cut[2]], 9 * k, 0.5, 6);
  kit.sparks(at, Math.round(9 * k), 2.4, {
    way: cut,
    spread: 0.5,
    size: 0.16,
    life: 16,
    stretch: 2.8,
    floor,
  });
  shed(kit, o, 2, [cut[0] * 0.6, 0.8, cut[2] * 0.6], 0.36);
};

const MARKS: Record<Bruise, Mark> = { slash, thrust, bash, nick };

export function gash(
  kit: Kit,
  kind: Bruise,
  { paint, ...o }: Omit<Gash, "paint"> & { paint?: V | undefined },
): void {
  MARKS[kind](kit, { ...o, paint: paint ?? RUST });
}
