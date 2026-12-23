import { CARDS, type ActionDef, type Lever, type MeleeDef, type MeleeKey, type Weapon } from "../tuning.ts";
import { ST, type Fighter, spec } from "./state.ts";

export type Trigger = Weapon | "melee";
export interface Arm {
  by: Trigger;
  def: ActionDef | MeleeDef;
  slot: number;
}

const SWING: Record<Lever, MeleeKey> = { fore: "f", side: "s", back: "b" };
const ROWS: readonly Trigger[] = ["main", "melee", "sub", "spShot", "spMelee", "chargeShot", "chargeMelee"];

export function armOf(f: Fighter, by: Trigger, lean?: Lever): ActionDef | MeleeDef | undefined {
  const { actions: a, melee, morph } = spec(f);
  const own = f.st === ST.morph ? morph?.arms[by as keyof NonNullable<typeof morph>["arms"]] : undefined;
  if (own) return own;
  if (by === "melee") return melee[lean ? SWING[lean] : "n"];
  const q = by === "main" ? (a.main[f.mode] ?? a.main[0]) : by === "sub" ? (a.sub[f.mode] ?? a.sub[0]) : a[by];
  return (lean && q?.lever?.[lean]) || q;
}

export const armsOf = (f: Fighter): Arm[] => ROWS.flatMap((by) => {
  const def = armOf(f, by);
  return def ? [{ by, def, slot: CARDS.get(def.id)!.slot }] : [];
});
