import type { Action } from "#/controls/index.ts";
import { INK, LEAN, SALT, alpha, type Brush, type Text } from "#/lettering/index.ts";
import type { Lever } from "#/tuning/index.ts";
import type { Key } from "./stock.ts";

export type Caps = (a: Action) => string;

const ARCADE: Partial<Record<Action, string>> = {
  shot: "A",
  melee: "B",
  jump: "C",
  sub: "A+B",
  spShot: "A+C",
  spMelee: "B+C",
  burst: "A+B+C",
};
export const arcade: Caps = (a) => ARCADE[a] ?? "";

const PRESSED: Record<Key, Action> = {
  main: "shot",
  sub: "sub",
  spShot: "spShot",
  spMelee: "spMelee",
  chargeShot: "shot",
  chargeMelee: "melee",
};
export const pressed = (caps: Caps, key: Key): string => caps(PRESSED[key]);

const LETTERS = { 28: 20, 34: 24, 40: 28 } as const satisfies Record<number, Text>;
export type Tall = keyof typeof LETTERS;

export const capLong = (b: Brush, s: string, tall: Tall): number =>
  Math.max(tall * 1.16, Math.min(tall * 3.4, b.sayLong(s, LETTERS[tall]) + tall * 0.62));

export function cap(
  b: Brush,
  s: string,
  x: number,
  y: number,
  tall: Tall,
  on = true,
  lit = false,
  wide = capLong(b, s, tall),
): number {
  b.slab(x, y, wide, tall, lit ? INK : on ? SALT : alpha(INK, 0.8));
  const ink = on && !lit ? INK : alpha(SALT, lit ? 1 : 0.62);
  b.say(s, x + (wide + tall * LEAN) / 2, y + tall * 0.8, LETTERS[tall], ink, {
    align: "center",
    room: wide - tall * 0.3,
  });
  return wide;
}

export const charged = (age: number): boolean => age > 0 && (age < 5 || age > 9);

export function holdCap(
  b: Brush,
  s: string,
  x: number,
  y: number,
  tall: Tall,
  wide: number,
  held: number,
  on: boolean,
  lit: boolean,
): void {
  const [paper, ink] = lit ? [INK, SALT] : on ? [SALT, INK] : [alpha(INK, 0.8), SALT];
  const pale = (k: number): string => alpha(ink, on ? k : k * 0.5);
  const long = Math.min(wide - 26, capLong(b, s, tall));
  b.slab(x, y, wide, tall, paper);
  b.say(s, x + (long + tall * LEAN) / 2, y + tall * 0.8, LETTERS[tall], alpha(ink, on ? 1 : 0.62), {
    align: "center",
    room: long - 5,
  });
  const [thick, rest] = [tall * 0.34, wide - long - 6];
  const [from, top] = [x + long + (tall * LEAN) / 3, y + (tall - thick) / 2];
  b.slab(from, top, rest, thick, pale(0.26));
  b.slab(from, top, rest * held, thick, pale(1));
}

const POINT: Record<Lever, readonly number[]> = {
  fore: [-Math.PI / 2],
  back: [Math.PI / 2],
  side: [0, Math.PI],
};

export function pointer(
  b: Brush,
  lever: Lever,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  for (const a of POINT[lever]) {
    const at = (t: number, k: number): [number, number] => [
      x + Math.cos(a + t) * r * k + Math.cos(a) * (lever === "side" ? r * 0.75 : 0),
      y + Math.sin(a + t) * r * k,
    ];
    b.area([at(0, 1), at(2.3, 0.9), at(-2.3, 0.9)], color);
  }
}
