export type Tongue = "ja" | "en";

export const TONGUES: readonly (readonly [Tongue, string])[] = [["ja", "日本語"]];
const KEY = "orvelka.tongue";

const asked =
  typeof document === "undefined" ? "" : new URLSearchParams(location.search).get("lang");

export const tongue: Tongue = asked === "en" ? "en" : "ja";
export const choose = (to: Tongue): void => localStorage.setItem(KEY, to);

const glyphs = new Set<string>();

export function spell(told: unknown): void {
  if (typeof told === "string" || typeof told === "function")
    for (const c of String(told)) if (c > "~") glyphs.add(c);
  if (typeof told === "object" && told) for (const v of Object.values(told)) spell(v);
}

type Told<T> = T extends string
  ? string
  : T extends (...given: never) => unknown
    ? T
    : { [K in keyof T]: Told<T[K]> };

export function words<T>(ja: T, en: Told<NoInfer<T>>): Told<T> {
  const told = tongue === "ja" ? (ja as Told<T>) : en;
  spell(told);
  return told;
}

export const BOT = "CPU";

export const lettersInUse = (): string => [...glyphs].join("");
