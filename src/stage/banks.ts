import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { surfaceAt } from "#/sim/index.ts";
import type { Solid, Stage } from "#/tuning/index.ts";
import type { V2, V3 } from "#/vec.ts";
import { hostsOf } from "./glass.ts";
import { halves, wideAt } from "./hulk.ts";
import { roll } from "./plan.ts";

type Standing = Extract<Solid, { t: "box" | "cyl" }>;
interface Bank {
  host: number;
  rings: V3[][];
  filled: boolean;
}

const TURN = Math.PI * 2;
const SUNK = 0.35;

function drift(stage: Stage, s: Standing, tall: number): V3[][] {
  const n = 60;
  const own = s.x * 0.37 + s.z * 0.71;
  const narrow = s.t === "cyl" ? s.r : Math.min(s.hx, s.hz);
  const [cosine, sine] = s.t === "box" ? [Math.cos(s.yaw), Math.sin(s.yaw)] : [1, 0];
  const edge = (u: number, grow: number): V2 => {
    const [c, q] = [Math.cos(u), Math.sin(u)];
    if (s.t === "cyl") return [c * (s.r + grow), q * (s.r + grow)];
    const k = 1 / Math.max(Math.abs(c) / s.hx, Math.abs(q) / s.hz);
    const l = Math.hypot(c * k, q * k);
    return [c * k * (1 + grow / l), q * k * (1 + grow / l)];
  };
  const rough = Math.min(1, narrow / 9);
  const heap = (i: number): number => {
    const u = (i / n) * TURN;
    return (
      tall *
      Math.max(
        0.12,
        0.42 +
          0.4 * Math.sin(u * 2 + own) +
          rough * (0.28 * Math.sin(u * 5 + own * 2.3) + 0.12 * Math.sin(u * 11 + own)),
      )
    );
  };
  const ring = (grow: (high: number) => number, lift: (high: number) => number): V3[] =>
    Array.from({ length: n }, (_, i): V3 => {
      const high = heap(i);
      const [u, v] = edge((-i / n) * TURN, grow(high));
      const [x, z] = [s.x + u * cosine + v * sine, s.z - u * sine + v * cosine];
      return [x, surfaceAt(stage, x, z) + lift(high), z];
    });
  return [
    ring(
      (h) => 1.6 + h * 2.6,
      () => -SUNK,
    ),
    ring(
      (h) => 0.8 + h * 1.2,
      (h) => h * 0.34,
    ),
    ring(
      (h) => 0.2 + h * 0.4,
      (h) => h * 0.78,
    ),
    ring(
      () => -0.7,
      (h) => h,
    ),
    ...(s.hp
      ? [
          ring(
            (h) => -Math.min(0.7 + h * 1.3, narrow * 0.85),
            (h) => h * 0.3,
          ),
        ]
      : []),
  ];
}

const KEEL = 1;
const PACE = 2.6;
const PROFILE = [
  [3.6, 0],
  [2.4, 0.07],
  [1.5, 0.2],
  [0.8, 0.42],
  [0.3, 0.72],
  [-0.12, 1],
] as const;
const BEHIND = { hull: [-0.9, 0.96], mouth: [-2.1, 0] } as const;

interface Foot {
  x: number;
  z: number;
  mouth: boolean;
}

function shoal([ox, oz]: V2, [from, to]: readonly [number, number]): V3[][] {
  const crest = (x: number, z: number): number =>
    5.2 + 1.9 * roll(ox + x, oz + z, 34, 61) + 0.7 * roll(ox + x, oz + z, 11, 62);
  const inner = (e: number, z: number): number => wideAt(z, crest(e * 25, z) + KEEL);
  const steps = Math.round((to - from) / PACE);
  const reach = Array.from(
    { length: steps + 1 },
    (_, i) => from + ((to - from) * i) / steps,
  ).filter((z) => inner(1, z) > 0 && inner(-1, z) > 0);
  const flank = (e: number) => (z: number) => ({ x: e * inner(e, z), z, mouth: false });
  const mouth = (z: number, e: number): Foot[] => {
    const [a, b] = [-e * inner(-e, z), e * inner(e, z)];
    const n = Math.floor(Math.abs(b - a) / PACE);
    return Array.from({ length: Math.max(0, n - 1) }, (_, i) => ({
      x: a + ((b - a) * (i + 1)) / n,
      z,
      mouth: true,
    }));
  };
  const line: Foot[] = [
    ...reach.map(flank(-1)),
    ...mouth(reach.at(-1)!, 1),
    ...reach.toReversed().map(flank(1)),
    ...mouth(reach[0]!, -1),
  ];
  const out = line.map((_, i): V2 => {
    const [a, c] = [line.at(i - 2)!, line[(i + 2) % line.length]!];
    const [dx, dz] = [c.x - a.x, c.z - a.z];
    const l = Math.hypot(dx, dz) || 1;
    return [-dz / l, dx / l];
  });
  return [...PROFILE, null].map((ring) =>
    line.map(({ x, z, mouth: open }, i): V3 => {
      const [grow, rise] = ring ?? (open ? BEHIND.mouth : BEHIND.hull);
      const tall = crest(x, z) * (open ? 0.62 : 1);
      const [nx, nz] = out[i]!;
      const wide = grow * tall * (1 + (grow > 0 ? 0.34 * roll(ox + x, oz + z, 21, 63) : 0));
      return [ox + x + nx * wide, rise * tall - (rise ? 0 : SUNK), oz + z + nz * wide];
    }),
  );
}

const TALL: Record<string, number> = { hull: 3.4, container: 1.3 };

function banksOf(stage: Stage): Bank[] {
  const hosts = hostsOf(stage);
  return stage.solids.flatMap((s, i): Bank[] => {
    const host = hosts[i]!;
    if (s.tag === "ship.stern")
      return Object.values(halves).map((part) => ({
        host,
        rings: shoal([s.x, s.z + 84], part),
        filled: false,
      }));
    if (s.t === "hill" || s.t === "ramp" || s.tag.startsWith("ship")) return [];
    const tall = TALL[s.tag] ?? (s.t === "cyl" && s.r < 4 ? 1.1 : 2.4);
    return [{ host, rings: drift(stage, s, tall), filled: !!s.hp }];
  });
}

export const footings = (stage: Stage): V2[][] =>
  banksOf(stage).map(({ rings: [low, next] }) =>
    low!.map(([x, , z], i): V2 => {
      const [u, y, w] = next![i]!;
      const t = SUNK / (SUNK + y - surfaceAt(stage, u, w));
      return [x + (u - x) * t, z + (w - z) * t];
    }),
  );

export function buildBanks(stage: Stage): BufferGeometry {
  const [at, host, index]: [number[], number[], number[]] = [[], [], []];
  for (const { host: own, rings, filled } of banksOf(stage)) {
    const [first, n] = [at.length / 3, rings[0]!.length];
    for (const p of rings.flat()) {
      at.push(...p);
      host.push(own);
    }
    for (let k = 0; k + 1 < rings.length; k++)
      for (let i = 0; i < n; i++) {
        const [a, b] = [first + k * n + i, first + k * n + ((i + 1) % n)];
        index.push(a, b, b + n, a, b + n, a + n);
      }
    if (!filled) continue;
    const top = first + (rings.length - 1) * n;
    for (let i = 1; i + 1 < n; i++) index.push(top, top + i, top + i + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute("aHost", new BufferAttribute(new Float32Array(host), 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
