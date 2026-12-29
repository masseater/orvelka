import {
  CARDS,
  MACHINES,
  namesOf,
  trunk,
  type MoveKey,
  type Route,
  type When,
} from "#/tuning/index.ts";

export interface Change {
  do: "add" | "cut" | "hit";
  from: MoveKey;
  to: MoveKey;
  when?: When;
}
export type Rates = readonly (readonly [from: MoveKey, to: MoveKey, rate: number])[];
export interface Rule {
  routes: readonly Route[];
  rates: Rates;
}

const leavesOf = (machine: number, name: string): string[] => [
  ...new Set(
    [...CARDS.values()]
      .filter((c) => c.machine === machine && namesOf(c.key).includes(name))
      .map((c) => c.key),
  ),
];
const alone = (machine: number, key: string): MoveKey =>
  (trunk(key) === key && leavesOf(machine, key).length > 1 ? `${key}.n` : key) as MoveKey;

const without = (
  machine: number,
  routes: readonly Route[],
  from: MoveKey,
  to: MoveKey,
): Route[] => {
  const drop = (list: readonly string[]): MoveKey[] =>
    list.flatMap((k) => {
      const leaves = leavesOf(machine, k);
      return leaves.includes(to)
        ? leaves.filter((q) => q !== to).map((q) => alone(machine, q))
        : [k as MoveKey];
    });
  return routes.flatMap((r): Route[] => {
    const [root, when, list, mode] = r;
    const roots = leavesOf(machine, root);
    if (when === "never" || !roots.includes(from)) return [r];
    return roots.flatMap((f): Route[] => {
      const left = f === from ? drop(list) : list;
      return left.length ? [[alone(machine, f), when, left as MoveKey[], mode]] : [];
    });
  });
};

export function ruleOf(machine: number, changes: readonly Change[], rates: Rates = []): Rule {
  let routes: Route[] = [...MACHINES[machine]!.routes];
  for (const { do: way, from, to, when = "fire" } of changes) {
    if (way !== "add") routes = without(machine, routes, from, to);
    if (way !== "cut")
      routes.push([alone(machine, from), way === "hit" ? "hit" : when, [alone(machine, to)]]);
  }
  return { routes, rates: [...rates, ...(MACHINES[machine]!.rates ?? [])] };
}
