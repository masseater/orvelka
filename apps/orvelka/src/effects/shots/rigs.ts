import { clamp } from "#/math.ts";
import type { V } from "#/render/index.ts";
import { groundAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { WEAVE } from "../columns.ts";
import type { Kit } from "../kit.ts";
import { massive } from "../omen.ts";
import { machineOf, outlined, ring, type Outline } from "../outline.ts";
import { LINE, type Knot } from "../strokes.ts";
import type { Spot } from "../weave.ts";
import type { Track } from "./track.ts";

const PACE = 8;
const LEAST = 3.4;
export const COOLING = 84;
const SPACING = 7;
const SALT: V = [0.98, 0.96, 0.9];

export interface Cast {
  readonly kit: Kit;
  readonly stage: Stage;
  readonly t: Track;
  readonly from: V;
  readonly dir: V;
  readonly long: number;
  readonly age: number;
  readonly power: number;
  readonly eye: Spot;
}

interface Rig {
  readonly weave: number;
  readonly draw: (c: Cast) => void;
}

const along = ([x, y, z]: V, [dx, dy, dz]: V, far: number): V => [
  x + dx * far,
  y + dy * far,
  z + dz * far,
];
const farFrom = ([x, y, z]: V, eye: Spot): number => Math.hypot(x - eye.x, y - eye.y, z - eye.z);

function band(
  { kit, t, from, dir, eye }: Cast,
  outline: Outline,
  far: number,
  r: number,
  alpha: number,
  heat = 0.28,
): void {
  if (alpha <= 0.01) return;
  const at = along(from, dir, far);
  const away = farFrom(at, eye);
  const facing = (k: Knot): number => {
    const o: V = [k.x - at[0], k.y - at[1], k.z - at[2]];
    const to = o[0] * (eye.x - at[0]) + o[1] * (eye.y - at[1]) + o[2] * (eye.z - at[2]);
    return to / Math.max(0.01, Math.hypot(...o) * away);
  };
  kit.strokes.line(
    LINE.ray,
    0.3,
    outlined(outline, at, dir, r),
    kit.sides.tone(t.team, 1.4, 0.12),
    () => Math.max(0.12 + r * 0.026, away * 0.0026),
    (_, k) => alpha * (0.42 + 0.58 * clamp(facing(k) * 2 + 0.6, 0, 1)),
    () => heat,
  );
}

function flying(c: Cast, count: number, gap: number, draw: (far: number, u: number) => void): void {
  const whole = count * gap;
  for (let i = 0; i < count; i++) {
    const far = (c.age * PACE + i * gap) % whole;
    if (far < 2 || far > Math.min(c.long, c.age * PACE)) continue;
    draw(far, far / whole);
  }
}

const CANONICAL: Rig = {
  weave: WEAVE.straight,
  draw(c) {
    const r = Math.max(LEAST, c.t.spec.radius);
    flying(c, 5, 34 + r * 4, (far, u) => {
      const k = (1 - u) ** 1.2 * c.power * Math.min(1, far / 24);
      band(c, ring, far, r * 1.14, k);
    });
    const spread = 0.4 + 0.6 * c.power;
    for (const [i, size] of [0.42, 0.72, 1.02].entries())
      band(c, ring, r * (0.4 - 0.1 * i), r * size * spread, c.power * (1 - 0.14 * i), 0.7);
  },
};

export const rigOf = (): Rig => CANONICAL;

export const ploughs = ({ source, spec }: Pick<Track, "source" | "spec">): boolean =>
  massive(spec) && machineOf(source) === "bollard";
export const smoulders = (t: Track): boolean => ploughs(t) && t.dying < COOLING;

export interface Rut {
  readonly at: V;
  readonly deep: number;
  readonly run: number;
}

export function rut(stage: Stage, from: V, dir: V, long: number, r: number): Rut[] {
  const list: Rut[] = [];
  for (let run = 0; run <= long; run += SPACING) {
    const [x, y, z] = along(from, dir, run);
    const g = groundAt(stage, x, z, y);
    list.push({
      at: [x, g + 0.3, z],
      deep: clamp((r * 1.2 - (y - g)) / (r * 0.3), 0, 1) * Math.min(1, run / 14),
      run,
    });
  }
  return list;
}

export function furrow(
  kit: Kit,
  stage: Stage,
  t: Track,
  from: V,
  dir: V,
  long: number,
  alpha: number,
): void {
  if (t.live && t.spec.life - t.age > 10) return;
  const ruts = rut(stage, from, dir, long, t.spec.radius);
  if (ruts.length < 2 || ruts.every((q) => q.deep <= 0)) return;
  const old = t.live ? 0 : t.dying + alpha;
  const bared = t.live ? clamp((10 - (t.spec.life - t.age - alpha)) / 8, 0, 1) : 1;
  const left = bared * clamp((COOLING - old) / 40, 0, 1);
  const wide = 0.36 * t.spec.radius * Math.min(1, (t.age + alpha) / 6);
  kit.strokes.line(
    LINE.furrow,
    t.id * 0.137,
    ruts.map(({ at: [x, y, z], run }) => ({ x, y, z, run })),
    SALT,
    (_, k) => wide * (0.86 + 0.14 * Math.sin(k.run * 0.09)),
    (_, k) => {
      const { at, deep } = ruts[Math.round(k.run / SPACING)]!;
      return deep * (1 - kit.lapped(at)) * left;
    },
    () => clamp(1 - old / 46, 0, 1),
  );
}
