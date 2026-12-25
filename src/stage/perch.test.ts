import type { BufferGeometry } from "three/webgpu";
import { describe, expect, test } from "vite-plus/test";
import { STAGES, SYSTEM, type Solid, type Stage } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";
import { buildBrittle } from "./brittle.ts";
import { hostsOf } from "./glass.ts";
import { buildDecks, buildStage } from "./scenery.ts";

type Upright = Extract<Solid, { y0: number }>;
type Triangle = [V3, V3, V3];

const STEP = 0.5;
const SOLE = 1.5;
const LOOSE = 0.15;
const TIPS = /^(rib|coral|windpump|ship\.funnel)$/;
const { radius, height } = SYSTEM.body;

const sidesOf = (s: Upright): [number, number, number] =>
  s.t === "cyl" ? [s.r, s.r, 0] : [s.hx, s.hz, s.yaw];

function within(s: Upright, x: number, z: number, room: number): boolean {
  const [hx, hz, yaw] = sidesOf(s);
  const [dx, dz, c, n] = [x - s.x, z - s.z, Math.cos(yaw), Math.sin(yaw)];
  return s.t === "cyl"
    ? Math.hypot(dx, dz) <= hx + room
    : Math.abs(dx * c - dz * n) <= hx + room && Math.abs(dx * n + dz * c) <= hz + room;
}

function skinsOf(stage: Stage): Map<number, Triangle[]> {
  const { near } = buildStage(stage);
  const { shape, chunks } = buildBrittle(stage);
  const decks = buildDecks(stage);
  const skins = new Map<number, Triangle[]>();
  const peel = (g: BufferGeometry, hostAt: (own: number) => number): void => {
    const [index, own, pos] = [
      g.getIndex()!.array,
      g.getAttribute("aHost").array,
      g.getAttribute("position").array,
    ];
    const corner = (i: number): V3 => {
      const v = index[i]! * 3;
      return [pos[v]!, pos[v + 1]!, pos[v + 2]!];
    };
    for (let i = 0; i < index.length; i += 3) {
      const host = hostAt(own[index[i]!]!);
      if (!skins.has(host)) skins.set(host, []);
      skins.get(host)!.push([corner(i), corner(i + 1), corner(i + 2)]);
    }
  };
  peel(near, (own) => own);
  peel(shape, (own) => chunks[own]!.host);
  if (decks) peel(decks, (own) => own);
  return skins;
}

interface Footing {
  floats: number;
  pokes: number;
}

function footingOf(stage: Stage, s: Upright, skin: readonly Triangle[]): Footing {
  const [hx, hz, yaw] = sidesOf(s);
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  const [wide, deep] = [hx, hz].map((h) => Math.floor((2 * h) / STEP) + 1) as [number, number];
  const [below, above] = [new Float32Array(wide * deep).fill(-Infinity), new Set<number>()];
  for (const triangle of skin) {
    const [a, b, d] = triangle.map(([x, y, z]): V3 => {
      const [dx, dz] = [x - s.x, z - s.z];
      return [(dx * c - dz * n + hx) / STEP, y, (dx * n + dz * c + hz) / STEP];
    }) as Triangle;
    const twice = (b[0] - a[0]) * (d[2] - a[2]) - (d[0] - a[0]) * (b[2] - a[2]);
    if (Math.abs(twice) < 1e-9) continue;
    const reach = (k: 0 | 2, most: number): [number, number] => [
      Math.max(0, Math.ceil(Math.min(a[k], b[k], d[k]))),
      Math.min(most - 1, Math.floor(Math.max(a[k], b[k], d[k]))),
    ];
    const [[i0, i1], [k0, k1]] = [reach(0, wide), reach(2, deep)];
    for (let k = k0; k <= k1; k++)
      for (let i = i0; i <= i1; i++) {
        const u = ((i - a[0]) * (d[2] - a[2]) - (d[0] - a[0]) * (k - a[2])) / twice;
        const v = ((b[0] - a[0]) * (k - a[2]) - (i - a[0]) * (b[2] - a[2])) / twice;
        if (Math.min(u, v, 1 - u - v) < -1e-6) continue;
        const y = a[1] + u * (b[1] - a[1]) + v * (d[1] - a[1]);
        const at = k * wide + i;
        if (y <= s.y1 + SOLE) below[at] = Math.max(below[at]!, y);
        else if (y < s.y1 + height) above.add(at);
      }
  }
  const taller = stage.solids.filter(
    (o): o is Upright => "y1" in o && o !== s && o.y1 > s.y1 && o.y0 < s.y1 + height,
  );
  const count = { all: 0, floats: 0, pokes: 0 };
  for (let k = 0; k < deep; k++)
    for (let i = 0; i < wide; i++) {
      const [u, v] = [i * STEP - hx, k * STEP - hz];
      const [x, z] = [s.x + u * c + v * n, s.z - u * n + v * c];
      if (!within(s, x, z, 1e-6) || taller.some((o) => within(o, x, z, radius))) continue;
      const at = k * wide + i;
      count.all++;
      if (above.has(at)) count.pokes++;
      else if (s.y1 - below[at]! > SOLE) count.floats++;
    }
  return { floats: count.floats / (count.all || 1), pokes: count.pokes / (count.all || 1) };
}

describe("機体が乗る所には、見えている面がある", () => {
  for (const stage of STAGES)
    test(`${stage.name}の足場で、足が宙に浮く所と、足に突き刺さる所は、合わせて上面の15%まで`, () => {
      const [skins, owner] = [skinsOf(stage), hostsOf(stage)];
      const poor = stage.solids.flatMap((s, i) => {
        if (s.t === "hill" || s.t === "ramp" || TIPS.test(s.tag)) return [];
        const { floats, pokes } = footingOf(stage, s, skins.get(owner[i]!) ?? []);
        return floats + pokes > LOOSE
          ? [`${s.tag} (${s.x}, ${s.z}): 浮く ${floats.toFixed(2)}、刺さる ${pokes.toFixed(2)}`]
          : [];
      });
      expect(poor).toEqual([]);
    }, 60000);
});
