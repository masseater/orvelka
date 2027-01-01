import { gripOf, heldOf } from "#/dossier/index.ts";
import type { Button, Lever, MoveCard } from "#/tuning/index.ts";
import { words } from "#/words.ts";

const HOLD = words("溜", "HOLD ");
const PUSH: Record<Button | "super", string> = {
  main: "A",
  melee: "B",
  sub: "A+B",
  spShot: "A+C",
  spMelee: "B+C",
  super: "A+B+C",
};
const WAY: Record<Lever, string> = { fore: "↑", side: "←→", back: "↓" };
export const AGAIN = PUSH.melee;

export function callOf(c: MoveCard): string {
  if (c.weapon === "counter") return "";
  const held = heldOf(c);
  if (held) return HOLD + PUSH[held === "shot" ? "main" : "melee"];
  const { button, lever } = gripOf(c);
  return (lever ? WAY[lever] : "") + PUSH[button];
}
