import { MACHINES, isMelee, type ActionDef, type MoveCard, type MoveKey } from "#/tuning/index.ts";
import { cling } from "./cling.ts";
import { cardsOf, pairsOf, type Pair } from "./pairs.ts";
import { playOut, type Beat, type Run, type Scene } from "./play.ts";

export const GAINS = ["fall", "sure", "chase", "cover", "cling"] as const;
export type Gain = (typeof GAINS)[number];
export interface Score {
  n: number;
  by: string;
}
export type Scores = Record<Gain, Score>;

const MINUTE = 3600;
const LANDINGS = 14.3;
const [SLACK, MORE] = [5, 1.15];
const [NEAR, FAR] = [
  [25, 40],
  [40, 70, 100],
];
const EDGES = [6, 25];
const MASH = { mash: true } as const;

const isShot = (c: MoveCard): boolean => !isMelee(c.def);
const act = (c: MoveCard): ActionDef => c.def as ActionDef;

const paceOf = (machine: number, c: MoveCard): number => {
  const own = act(c).ammo ? c : cardsOf(machine).find((q) => q.slot === c.slot && act(q).ammo);
  const ammo = own && act(own).ammo;
  if (!ammo || ammo.mode === "land") return LANDINGS;
  return Math.min(LANDINGS, (MINUTE / ammo.reload) * (ammo.mode === "each" ? 1 : ammo.max));
};

function fallsOf(machine: number, pairs: readonly Pair[]): Score {
  const best = new Map<number, Score>();
  for (const { a, b, when } of pairs) {
    if (when === "hit" || a.weapon.startsWith("charge") || !isShot(a) || !isShot(b)) continue;
    if (act(a).move !== "stop" || act(b).move !== "free") continue;
    const n = Math.min(paceOf(machine, a), paceOf(machine, b));
    if (n > (best.get(a.slot)?.n ?? 0)) best.set(a.slot, { n, by: a.def.label });
  }
  const all = [...best.values()].toSorted((p, q) => q.n - p.n);
  return { n: Math.round(all.reduce((n, s) => n + s.n, 0)), by: all.map((s) => s.by).join("、") };
}

const covers = ({ def }: MoveCard): boolean => {
  const d = def as ActionDef;
  return (
    !!d.armor ||
    !!d.barrier ||
    !!d.spawns?.some((s) => s.shot.kind === "wall") ||
    (d.glide !== undefined && d.glide.toward !== "enemy" && d.move === "stop")
  );
};

const after = ({ marks, hits }: Run, only: boolean): number => {
  const at = marks[1]?.at ?? Number.POSITIVE_INFINITY;
  return hits.reduce((n, h) => n + (h.at > at && (h.held || !only) ? h.dmg : 0), 0);
};

export function scoresOf(machine: number): Scores {
  const m = MACHINES[machine]!;
  const pairs = pairsOf(machine);
  const top = { sure: { n: 0, by: "" }, chase: { n: 0, by: "" } };
  const safe = new Set<string>();
  const seen = new Set<string>();
  for (const { a, b } of pairs) {
    const [from, to] = [a.key as MoveKey, b.key as MoveKey];
    const by = `${a.def.label}→${isShot(b) ? b.def.label : "格闘"}`;
    if (isShot(b) && covers(b)) safe.add(a.def.label);
    if (seen.has(from + to)) continue;
    seen.add(from + to);
    const last: Beat = { do: to, ...(isShot(b) ? {} : MASH) };
    const ways: Beat[][] = [
      [{ do: from }, last],
      [{ do: from }, { do: "dash", on: "fire" }, { ...last, on: 6 }],
    ];
    const gap = (scene: Omit<Scene, "machine" | "beats">, only: boolean): number => {
      const [link, dash] = ways.map((beats) =>
        after(playOut({ machine, beats, ...scene }, null), only),
      ) as [number, number];
      return link > dash * MORE && link - dash > SLACK ? link - dash : 0;
    };
    const rise = (gain: "sure" | "chase", n: number): void => {
      if (n > top[gain].n) top[gain] = { n, by };
    };
    const reach = isShot(a) && isShot(b);
    for (const far of reach ? FAR : NEAR) rise("sure", gap({ far }, true));
    if (reach)
      for (const dodge of ["flee", "dash"] as const)
        for (const edge of EDGES) rise("chase", gap({ far: m.lock - edge, dodge }, false));
  }
  const { idle, best } = cling(machine);
  return {
    fall: fallsOf(machine, pairs),
    ...top,
    cover: { n: safe.size, by: [...safe].join("、") },
    cling: { n: best.frames - idle, by: best.way.join("→") },
  };
}
