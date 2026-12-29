import { clamp } from "#/math.ts";
import type { Bow } from "./body.ts";
import { mix } from "./keyframes.ts";
import type { Chassis, Pose } from "./pose.ts";

const JOINTS = [
  ["waistX", "chestX"],
  ["waistY", "chestY"],
  ["waistZ", "chestZ"],
] as const;

const within = (x: number, most: number, give: number): number =>
  mix(clamp(x, -most, most), x, give);

export function stiffen(p: Pose, { trunk, depth, lean, cant, give, nod }: Chassis, thud: number) {
  for (const [waist, chest] of JOINTS) {
    p[waist] += p[chest] * trunk;
    p[chest] *= 1 - trunk;
  }
  const bent = p.pitch + p.waistX + p.chestX;
  p.pitch += within(bent, lean, give) - bent;
  p.roll = within(p.roll, cant, give);
  p.py = Math.max(p.py, mix(-depth, p.py, give));
  p.waistX -= thud * nod;
}

export const joined = (bow: Bow, { trunk }: Chassis): Bow => ({
  ...bow,
  waist: bow.waist + bow.chest * trunk,
  chest: bow.chest * (1 - trunk),
});
