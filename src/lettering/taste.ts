import { SIDE, SIDES } from "./palette.ts";

export const taste = { size: 1 };

export function dress({ size, sides }: { size: number; sides: number }): void {
  taste.size = size;
  SIDE.splice(0, 2, ...SIDES[sides]!);
  SIDE.forEach((color, i) =>
    document.documentElement.style.setProperty(["--own", "--foe"][i]!, color),
  );
}
