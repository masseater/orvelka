import { TAU } from "#/math.ts";
import type { V } from "#/render/index.ts";
import type { Knot } from "./strokes.ts";
import { frameOf } from "./torrent.ts";

const SIDES = 36;
const TRI = TAU / 3;
const CORNER = 0.75;
const SWEEP = 1.35;

export type Outline = (
  turn: number,
  r: number,
  pitch: number,
) => readonly [out: number, back: number];

export const ring: Outline = (_, r) => [r, 0];
export const sail: Outline = (turn, r) => {
  const off = Math.abs(((((turn - TAU / 4) % TRI) + TRI) % TRI) / (TRI / 2) - 1);
  const flare = CORNER * off ** 2.2;
  return [r * (1 + flare), r * flare * SWEEP];
};
const helix: Outline = (turn, r, pitch) => [r, (turn / TAU) * pitch];

const OUTLINES: Record<string, Outline> = { halyard: sail, bollard: helix };
export const machineOf = (source: string): string => source.split(".", 1)[0]!;
export const outlineOf = (source: string): Outline => OUTLINES[machineOf(source)] ?? ring;

export function outlined(
  outline: Outline,
  at: V,
  dir: V,
  r: number,
  pitch = 0,
  sides = SIDES,
): Knot[] {
  const [side, up] = frameOf(dir);
  return Array.from({ length: sides + 1 }, (_, i): Knot => {
    const turn = (i / sides) * TAU;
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
