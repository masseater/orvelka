import type { Screen } from "./screen.ts";

const found = import.meta.glob<{ default: Screen }>("./screens/*.ts");
const fileOf = (name: string): string => `./screens/${name}.ts`;

export const SCREENS = Object.keys(found).map((f) => f.slice(fileOf("").length - 3, -3));
export const pick = async (name: string): Promise<Screen> => (await found[fileOf(name)]!()).default;
