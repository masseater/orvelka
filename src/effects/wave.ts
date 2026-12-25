import type { Vector3 } from "three/webgpu";
import type { V } from "#/render/index.ts";
import { groundAt, wallHeight, type Shot } from "#/sim/index.ts";
import type { ShotSpec, Stage } from "#/tuning/index.ts";
import type { Kit } from "./kit.ts";
import { ARC } from "./trails.ts";

const ROLL = 25;
const LANES = 9;
const SPAN = 6.6;
const FROTH: V = [1.55, 1.52, 1.45];
const spanOf = (s: ShotSpec): number => (s.kind === "wall" ? s.radius : SPAN);

type Curve = readonly [number, number, number, number];
const along = ([a, b, c, d]: Curve, v: number): number => {
  const u = 1 - v;
  return a * u * u * u + b * 3 * u * u * v + c * 3 * u * v * v + d * v * v * v;
};
const BACK = { ahead: [-1.3, -0.62, -0.3, 0.52], up: [0, 0.1, 1.34, 0.86] } as const;
const FACE = { ahead: [0.42, -0.34, -0.3, 0.52], up: [0, 0.06, 1.02, 0.86] } as const;

export interface Breaker {
  id: number;
  team: number;
  spec: ShotSpec;
  dir: Vector3;
  age: number;
  pts: readonly { x: number; y: number; z: number }[];
}

export function breaker(
  kit: Kit,
  stage: Stage,
  t: Breaker,
  p: Vector3,
  alpha: number,
  eye: Vector3,
): void {
  const { arcs, trails, sides } = kit;
  const { dir, spec, id } = t;
  const age = t.age + alpha;
  const flat = Math.hypot(dir.x, dir.z) || 1;
  const [fx, fz] = [dir.x / flat, dir.z / flat];
  const left = Math.min(1, Math.max(0, (spec.life - age) / 8 + 0.1));
  const grown = Math.min(1, 0.35 + age / 8);
  const g = groundAt(stage, p.x, p.z, p.y);
  const lift = Math.max(0, p.y - g - 13);
  const span = spanOf(spec);
  const bow = (q: number): number => q * q * 3.4 * (span / SPAN);
  const tall =
    (spec.kind === "wall" ? wallHeight(spec) : p.y + 1.4 - g - lift) * grown * left ** 0.4;
  const spot = (across: number, ahead: number, y: number): V => [
    p.x + fx * ahead + fz * across * grown,
    y,
    p.z + fz * ahead - fx * across * grown,
  ];
  const rows = Array.from({ length: ROLL }, (_, i) => {
    const q = (i / (ROLL - 1)) * 2 - 1;
    const [x, , z] = spot(q * span, -bow(q), 0);
    const crest =
      1 +
      0.1 * Math.sin(q * 5.3 + age * 0.17 + id) +
      0.07 * Math.sin(q * 12.1 - age * 0.29 + id * 2.3);
    return {
      q,
      low: groundAt(stage, x, z, p.y) + lift,
      h: tall * (1 - Math.abs(q) ** 2.8) ** 0.6 * crest,
    };
  });
  const sheet = ({ ahead, up }: typeof BACK | typeof FACE, k: number): void =>
    arcs.sheet(
      ROLL,
      LANES,
      (i, v) => {
        const { q, low, h } = rows[i]!;
        return spot(q * span, h * along(ahead, v) - bow(q), low + h * along(up, v));
      },
      sides.tone(t.team, k),
      ARC.surf,
      (id * 0.31) % 7,
      () => left,
    );
  const behind = (eye.x - p.x) * fx + (eye.z - p.z) * fz < 0;
  if (behind) sheet(FACE, 0.7);
  sheet(BACK, 1.1);
  if (!behind) sheet(FACE, 0.7);
  const foam = (list: V[], wide: number, k: (u: number) => number): void =>
    trails.add(
      list.map(([x, y, z]) => ({ x, y, z })),
      () => wide,
      FROTH,
      (u) => k(u) * left,
    );
  foam(
    rows.map(({ q, low, h }) => spot(q * span, h * 0.44 - bow(q), low + 0.6)),
    0.6 + span * 0.05,
    (u) => Math.sin(u * Math.PI) ** 0.5 * 0.85,
  );
  if (lift > 0) return;
  for (const s of [-1, 1])
    foam(
      t.pts.map((q) => [
        q.x + fz * s * span * 0.72,
        groundAt(stage, q.x, q.z, q.y) + 0.4,
        q.z - fx * s * span * 0.72,
      ]),
      1.5,
      (u) => u * u * 0.34,
    );
}

export function spray(kit: Kit, stage: Stage, s: Shot, dir: Vector3): void {
  const span = spanOf(s.spec);
  const big = span / SPAN;
  const g = groundAt(stage, s.x, s.z, s.y);
  const [ox, oz] = [dir.z, -dir.x];
  const tall = s.spec.kind === "wall" ? wallHeight(s.spec) : 1.4 + s.y - g;
  for (let i = 0; i < Math.round(big * 1.4); i++) {
    const q = kit.r(0.86);
    const [out, back] = [q * span, q * q * 3.4 * big];
    const h = tall * (1 - Math.abs(q) ** 2.8) ** 0.6;
    const crest = i % 2 === 0;
    const ahead = h * (crest ? 0.4 : 0.5) - back;
    kit.spume(
      [
        s.x + dir.x * ahead + ox * out,
        g + (crest ? h * 0.95 : 0.8),
        s.z + dir.z * ahead + oz * out,
      ],
      1,
      {
        stage,
        way: crest
          ? [-dir.x * 0.25, 0.42, -dir.z * 0.25]
          : [dir.x * 0.8 + ox * q * 0.5, 0.34, dir.z * 0.8 + oz * q * 0.5],
        speed: 0.95,
        size: crest ? 1.5 + 0.3 * big : 1.3 + 0.35 * big,
        life: 22,
      },
    );
  }
  if (s.y - g < 15 && s.age % 2 === 0)
    kit.puffs([s.x - dir.x * 7 * big, g, s.z - dir.z * 7 * big], 3, {
      stage,
      size: 1.5,
      speed: 0.5,
      alpha: 0.5,
      life: 30,
      up: 0.05,
      ring: 2.4 * big,
    });
}
