import { MathUtils, type Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { V } from "#/render/index.ts";
import type { Kit } from "../kit.ts";
import { machineOf } from "../outline.ts";
import { PAINT } from "../ruin.ts";
import type { Along, Knot } from "../strokes.ts";
import type { Track } from "./track.ts";

const SPENT = { tone: 0.5, wide: 0.6 };
const LEAST = 0.0052;
const LENS = { gone: 6, whole: 16 };
const TINT = 0.22;

export interface Sign {
  readonly keep: number;
  readonly draw: (f: Flight) => void;
  readonly leave?: (kit: Kit, t: Track) => void;
}

export interface Flight {
  readonly kit: Kit;
  readonly t: Track;
  readonly p: Vector3;
  readonly eye: Vector3;
  readonly path: readonly Knot[];
  readonly run: number;
  readonly fresh: boolean;
  readonly floor: number;
  readonly fade: number;
  readonly keep: number;
  readonly side: V;
}

export const leastAt = (p: Vector3, eye: Vector3): number => p.distanceTo(eye) * LEAST;
export const offLens = (floor: number): number =>
  MathUtils.smoothstep(floor / LEAST, LENS.gone, LENS.whole);

export const sideOf = (
  { sides }: Kit,
  { team, homing, source }: Pick<Track, "team" | "homing" | "source">,
): V => {
  const base = sides.tone(team, SPENT.tone + (1 - SPENT.tone) * homing);
  const paint = PAINT[machineOf(source)];
  if (!paint) return base;
  const peak = Math.max(0.01, paint[0], paint[1], paint[2]);
  const scale = Math.max(base[0], base[1], base[2]) / peak;
  return [
    base[0] * (1 - TINT) + paint[0] * scale * TINT,
    base[1] * (1 - TINT) + paint[1] * scale * TINT,
    base[2] * (1 - TINT) + paint[2] * scale * TINT,
  ];
};

export function tail(
  { kit, side, t: { homing } }: Flight,
  kind: number,
  seed: number,
  path: readonly Knot[],
  wide: Along<number>,
  alpha: Along<number>,
  heat: Along<number>,
): void {
  const slim = SPENT.wide + (1 - SPENT.wide) * homing;
  kit.strokes.line(
    kind,
    seed,
    path,
    side,
    (u, k) => wide(u, k) * slim,
    alpha,
    (u, k) => heat(u, k) * homing,
  );
}

export function flightOf(
  kit: Kit,
  t: Track,
  p: Vector3,
  alpha: number,
  eye: Vector3,
  keep: number,
  fresh: boolean,
): Flight {
  const last = t.pts.at(-1);
  const run = last ? last.run - (t.live ? (1 - alpha) * t.step.length() : 0) : 0;
  return {
    kit,
    t,
    p,
    eye,
    path: t.live && last ? [...t.pts.slice(0, -1), { x: p.x, y: p.y, z: p.z, run }] : t.pts,
    run,
    fresh,
    floor: leastAt(p, eye),
    fade: t.live ? 1 : 0,
    keep,
    side: sideOf(kit, t),
  };
}

export const left = ({ path, keep, t }: Flight, u: number): number =>
  clamp(1 - ((1 - u) * (path.length - 1) + t.dying) / keep, 0, 1);

export const thinned = (path: readonly Knot[], fine: number, gap: number): Knot[] =>
  path.filter(
    (k, i) =>
      i === 0 ||
      i >= path.length - fine ||
      Math.floor(k.run / gap) !== Math.floor(path[i - 1]!.run / gap),
  );

export function beads(path: readonly Knot[], gap: number): Knot[] {
  const [first, last] = [path[0]!, path.at(-1)!];
  const out: Knot[] = [first];
  let i = 0;
  for (let run = Math.floor(first.run / gap + 1) * gap; run < last.run; run += gap) {
    while (path[i + 1]!.run < run) i++;
    const [a, b] = [path[i]!, path[i + 1]!];
    const k = (run - a.run) / (b.run - a.run);
    out.push({
      x: a.x + (b.x - a.x) * k,
      y: a.y + (b.y - a.y) * k,
      z: a.z + (b.z - a.z) * k,
      run,
    });
  }
  out.push(last);
  return out;
}
