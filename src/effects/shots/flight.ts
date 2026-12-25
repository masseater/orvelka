import type { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { V } from "#/render/index.ts";
import type { Kit } from "../kit.ts";
import type { Along, Knot } from "../strokes.ts";
import type { Spot } from "../weave.ts";
import type { Track } from "./track.ts";

const SPENT = { tone: 0.5, wide: 0.6 };
const LEAST = 0.0052;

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

export const sideOf = ({ sides }: Kit, { team, homing }: Pick<Track, "team" | "homing">): V =>
  sides.tone(team, SPENT.tone + (1 - SPENT.tone) * homing);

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

export const apart = (k: Spot, { x, y, z }: Vector3): number =>
  Math.hypot(k.x - x, k.y - y, k.z - z);

export const behind = (p: Vector3, dir: Vector3, k: number): Spot => ({
  x: p.x - dir.x * k,
  y: p.y - dir.y * k,
  z: p.z - dir.z * k,
});
