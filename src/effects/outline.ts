import { TAU } from "#/math.ts";
import type { V } from "#/render/index.ts";
import type { V3 } from "#/vec.ts";
import type { Knot } from "./strokes.ts";
import { frameOf } from "./torrent.ts";

const SIDES = 36;

export type Outline = (
  turn: number,
  r: number,
  pitch: number,
) => readonly [out: number, back: number];

export const ring: Outline = (_, r) => [r, 0];
export const machineOf = (source: string): string => source.split(".", 1)[0]!;
export const outlineOf = (): Outline => ring;

export function outlined(outline: Outline, at: V, dir: V3, r: number, pitch = 0): Knot[] {
  const [side, up] = frameOf(dir);
  return Array.from({ length: SIDES + 1 }, (_, i): Knot => {
    const turn = (i / SIDES) * TAU;
    const [out, back] = outline(turn, r, pitch);
    const [c, s] = [Math.cos(turn) * out, Math.sin(turn) * out];
    return {
      x: at[0] + side[0] * c + up[0] * s - dir[0] * back,
      y: at[1] + side[1] * c + up[1] * s - dir[1] * back,
      z: at[2] + side[2] * c + up[2] * s - dir[2] * back,
      run: i,
    };
  });
}
