import { describe, expect, it } from "vite-plus/test";
import { CARDS, MACHINES, isMelee, trunk, type ActionDef, type MoveCard } from "#/tuning/index.ts";
import type { Act } from "./action-kit.ts";
import { actOf } from "./action-poses.ts";
import type { Part } from "./pose.ts";

const NEXT = ["main", "sub", "spShot", "spMelee"] as const;
const FROM: readonly string[] = [...NEXT, "chargeShot", "chargeMelee"];
const CREW = MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.name, i] as const]));
const HARD = 2;
const SWUNG = 0.65;
const FOLDED = 0.5;

type Place = "R" | "L" | "back" | "body";

const defOf = (c: MoveCard): ActionDef => c.def as ActionDef;
const seen = (c: MoveCard): Act => actOf(`${c.id}.0`, defOf(c).weapon ?? "shot");
const swing = (p: Part, side: "r" | "l"): number =>
  Math.max(Math.abs((p[`${side}x`] ?? 0.1) - 0.1), Math.abs((p[`${side}z`] ?? 0.25) - 0.25));
const swung = (parts: readonly (Part | undefined)[]): Place[] =>
  (["R", "L"] as const).filter((side) =>
    parts.some((p) => p && swing(p, side === "R" ? "r" : "l") > SWUNG),
  );
const aimed = ({ two, aim }: Act): Place[] =>
  two || aim === "both" ? ["R", "L"] : aim === "body" ? ["back"] : aim ? [aim] : [];

const taken = (c: MoveCard): Set<Place> => {
  const a = seen(c);
  const { blow, spawns } = defOf(c);
  const both = a.two || a.aim === "both";
  const hard = (a.kick ?? 0) >= HARD;
  const beam = spawns?.some((s) => s.shot.kind === "laser") ?? false;
  const folded = [a.ready, a.fire].some((p) => (p?.pack ?? 0) >= FOLDED);
  return new Set<Place>([
    ...(both || beam || hard ? aimed(a) : []),
    ...swung([a.ready, a.fire]),
    ...(blow || folded || (both && (beam || hard)) ? (["body"] as const) : []),
  ]);
};
const needed = (c: MoveCard): Place[] => {
  const a = seen(c);
  return ["body", ...(a.aim || a.two ? aimed(a) : swung([a.ready]))];
};

const closedPairs = (machine: number): [MoveCard, MoveCard][] => {
  const m = MACHINES[machine]!;
  const cards = [...CARDS.values()].filter(
    (c) => c.machine === machine && !c.fly && !isMelee(c.def) && FROM.includes(c.weapon),
  );
  const inMode = (c: MoveCard, mode: number): boolean => c.mode < 0 || c.mode === mode;
  return m.modes.flatMap((_, mode) =>
    cards
      .filter((c) => inMode(c, mode))
      .flatMap((c) => {
        const after = defOf(c).mode?.set ?? mode;
        const rows = m.routes.filter(
          ([from, , , form]) =>
            (from === c.key || from === trunk(c.key)) && (form === undefined || form === after),
        );
        return cards
          .filter((n) => (NEXT as readonly string[]).includes(n.key) && inMode(n, after))
          .filter((n) => n.key !== trunk(c.key) && defOf(n).mode?.set !== after)
          .filter((n) => {
            const own = rows.filter(([, , to]) => (to as readonly string[]).includes(n.key));
            return !own.length || own.some(([, when]) => when === "never");
          })
          .map((n): [MoveCard, MoveCard] => [c, n]);
      }),
  );
};

describe("出せないキャンセルの見え方", () => {
  it.each(CREW)("%s: 続けて出せない武装は、手、砲、体のどれかがふさがって見える", (_, i) => {
    const bare = closedPairs(i)
      .filter(([c, n]) => !needed(n).some((p) => taken(c).has(p)))
      .map(([c, n]) => `${defOf(c).label}→${defOf(n).label}`);
    expect([...new Set(bare)]).toEqual([]);
  });
});
