import { MACHINES, SYSTEM } from "../../src/tuning.ts";

export interface Edit {
  path: string;
  to?: number;
  times?: number;
}

type Tree = Record<string, unknown>;
const RULES = SYSTEM as Tree;
const MOVING = ["inertia", "step", "move"];

function leaves(at: Tree, path: string): string[] {
  return Object.entries(at).flatMap(([k, v]) => (typeof v === "number" ? [`${path}.${k}`] : typeof v === "object" && v !== null ? leaves(v as Tree, `${path}.${k}`) : []));
}
export const KNOBS: readonly string[] = MOVING.flatMap((k) => leaves((RULES[k] ?? {}) as Tree, k));

export function bend(edits: readonly Edit[]): (() => void) | null {
  const found = edits.map(({ path, to, times = 1 }) => {
    const keys = path.split(".");
    const own = MACHINES.find((m) => m.id === keys[0]) as Tree | undefined;
    const last = keys.pop()!;
    const at = keys.slice(own ? 1 : 0).reduce<Tree | undefined>((o, k) => o?.[k] as Tree | undefined, own ?? RULES);
    const was = at?.[last];
    return typeof was === "number" ? { at: at!, last, was, now: to ?? was * times } : null;
  });
  if (found.includes(null)) return null;
  for (const q of found) q!.at[q!.last] = q!.now;
  return () => {
    for (const q of found) q!.at[q!.last] = q!.was;
  };
}
