import { CARDS, MACHINES, trunk, type MoveCard, type MoveKey } from "#/tuning/index.ts";

export const cardsOf = (machine: number): MoveCard[] =>
  [...CARDS.values()].filter(
    (c) =>
      c.machine === machine &&
      !c.fly &&
      !["branch", "counter", "super", "melee"].includes(c.weapon),
  );
export const bladeCard = (machine: number, k = "n"): MoveCard =>
  [...CARDS.values()].find((c) => c.machine === machine && c.key === `melee.${k}`)!;

const agree = (a: MoveCard, b: MoveCard): boolean => a.mode < 0 || b.mode < 0 || a.mode === b.mode;

export interface Pair {
  a: MoveCard;
  b: MoveCard;
  when: string;
}
export function pairsOf(machine: number): Pair[] {
  const m = MACHINES[machine]!;
  const all = cardsOf(machine);
  return all.flatMap((a) => {
    const nexts = [
      ...all.filter((b) => b.weapon !== "chargeShot" && b.weapon !== "chargeMelee"),
      bladeCard(machine),
    ];
    return nexts.flatMap((b) => {
      const hit = m.routes.filter(
        ([from, , to, mode]) =>
          (from === a.key || from === trunk(a.key)) &&
          (mode === undefined || a.mode < 0 || a.mode === mode) &&
          (mode === undefined || b.mode < 0 || b.mode === mode) &&
          to.some((k: MoveKey | string) => k === b.key || k === trunk(b.key)),
      );
      if (!hit.length || hit.some(([, w]) => w === "never") || a === b) return [];
      if (!agree(a, b)) return [];
      return [{ a, b, when: String(hit[0]![1]) }];
    });
  });
}
