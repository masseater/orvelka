import {
  CARDS,
  MACHINES,
  trunk,
  type Magazine,
  type MoveKey,
  type Route,
  type Stand,
  type When,
} from "#/tuning/index.ts";

export type Change =
  | { do: "add"; from: MoveKey; to: MoveKey; when?: When }
  | { do: "cut"; from: MoveKey; to: MoveKey }
  | { do: "stay"; from: MoveKey; to: MoveKey }
  | { do: "swap"; from: MoveKey; routes: readonly Route[] }
  | { do: "load"; from: MoveKey; ammo: Magazine };

export interface Rule {
  routes: readonly Route[];
  stands: readonly Stand[];
  loads: readonly (readonly [from: MoveKey, ammo: Magazine])[];
}

const leavesOf = (machine: number, key: string): MoveKey[] => {
  const all = [...CARDS.values()]
    .filter((c) => c.machine === machine && (c.key === key || trunk(c.key) === key))
    .map((c) => c.key as MoveKey);
  return all.length ? [...new Set(all)] : [key as MoveKey];
};

const many = (machine: number, key: MoveKey): boolean =>
  trunk(key) === key && leavesOf(machine, key).length > 1;

function without(machine: number, routes: readonly Route[], from: MoveKey, to: MoveKey): Route[] {
  if (!many(machine, from) && !many(machine, to)) return [...routes, [from, "never", [to]]];
  return routes.flatMap((r): Route[] => {
    const [root, when, list, mode] = r;
    if (when === "never" || root !== from || !list.includes(to)) return [r];
    const put = (f: MoveKey, keys: MoveKey[]): Route[] =>
      keys.length ? [[f, when, keys, mode]] : [];
    const others = (key: MoveKey): MoveKey[] => leavesOf(machine, key).filter((k) => k !== key);
    return [
      [root, when, list.filter((k) => k !== to), mode],
      ...put(from, others(to)),
      ...(many(machine, from) ? others(from).flatMap((f) => put(f, [to])) : []),
    ];
  });
}

export function ruleOf(machine: number, changes: readonly Change[]): Rule {
  let routes: Route[] = [...MACHINES[machine]!.routes];
  const stands: Stand[] = [];
  const loads: [MoveKey, Magazine][] = [];
  for (const c of changes) {
    if (c.do === "add") {
      const { from, to, when = "fire" } = c;
      const open = (k: MoveKey): boolean =>
        changes.some((q) => q.do === "add" && q.from === from && q.to === k) ||
        routes.some(
          ([f, w, l]) =>
            w !== "never" &&
            (f === from || f === trunk(from)) &&
            (l.includes(k) || l.includes(trunk(k) as MoveKey)),
        );
      const shut = trunk(to) === to ? leavesOf(machine, to).filter((k) => !open(k)) : [];
      routes = [
        ...routes,
        [from, when, [to]],
        ...(shut.length ? [[from, "never", shut] as const] : []),
      ];
    }
    if (c.do === "swap") routes = [...routes.filter(([f]) => f !== c.from), ...c.routes];
    if (c.do === "cut") routes = without(machine, routes, c.from, c.to);
    if (c.do === "stay") stands.push([c.from, c.to]);
    if (c.do === "load") loads.push([c.from, c.ammo]);
  }
  return { routes, stands, loads };
}
