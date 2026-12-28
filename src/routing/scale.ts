import { MACHINES, isMelee, type ActionDef } from "#/tuning/index.ts";
import { cardsOf, pairsOf } from "./pairs.ts";

export interface Descent {
  from: string[];
  per: number;
  charge: boolean;
  free: boolean;
}
const MINUTE = 3600;
const LANDINGS = 14.3;

export function descentsOf(machine: number): Descent[] {
  const m = MACHINES[machine]!;
  const found = new Map<number, Descent>();
  for (const { a, b, when } of pairsOf(machine)) {
    if (when === "hit" || isMelee(a.def) || isMelee(b.def)) continue;
    const [was, next] = [a.def as ActionDef, b.def as ActionDef];
    if (was.move !== "stop" || next.move !== "free") continue;
    if (m.stands?.some(([f, t]) => f === a.key && t === b.key)) continue;
    const { ammo } = (cardsOf(machine).find((c) => c.slot === a.slot && "ammo" in c.def)?.def ??
      {}) as ActionDef;
    const charge = a.weapon.startsWith("charge");
    const every = ammo && ammo.reload / (ammo.mode === "each" ? 1 : ammo.max);
    const each = MINUTE / (charge ? m.charge.shot : (every ?? 0));
    const free = !Number.isFinite(each);
    const per = free || ammo?.mode === "land" ? LANDINGS : each;
    const now = found.get(a.slot) ?? { from: [], per, charge, free };
    if (!now.from.includes(a.def.label)) now.from.push(a.def.label);
    found.set(a.slot, now);
  }
  return [...found.values()];
}

const [SHORT, APART, BONUS] = [160, 50, 3];
const BASE: Record<number, number> = { 3000: 14, 2500: 11, 2000: 8, 1500: 6 };
export function frameOf(machine: number): number {
  const m = MACHINES[machine]!;
  const peers = MACHINES.filter((q) => q.cost === m.cost);
  const mean = peers.reduce((n, q) => n + q.hp, 0) / peers.length;
  return (
    BASE[m.cost]! +
    (m.lock <= SHORT ? BONUS : 0) +
    (m.hp <= mean - APART ? BONUS : m.hp >= mean + APART ? -BONUS : 0)
  );
}
