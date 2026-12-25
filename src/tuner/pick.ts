import type { Screen } from "./screen.ts";

const DIR = "./screens/";
const found = import.meta.glob<Screen>("./screens/*.ts", { eager: true, import: "default" });

export const SCREENS: ReadonlyMap<string, Screen> = new Map(
  Object.entries(found).map(([file, screen]) => [file.slice(DIR.length, -3), screen]),
);
