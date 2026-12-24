import { type ActionDef, type Lever, type MeleeDef, type MeleeKey, type Weapon } from "../tuning.ts";
import { ST, type Fighter, spec } from "./state.ts";

export type Trigger = Weapon | "melee";

const SWING: Record<Lever, MeleeKey> = { fore: "f", side: "s", back: "b" };

export function armOf(f: Fighter, by: Trigger, lean?: Lever): ActionDef | MeleeDef | undefined {
  const { actions: a, melee, morph } = spec(f);
  const own = f.st === ST.morph ? morph?.arms[by as keyof NonNullable<typeof morph>["arms"]] : undefined;
  if (own) return own;
  if (by === "melee") return melee[lean ? SWING[lean] : "n"];
  const q = by === "main" ? (a.main[f.mode] ?? a.main[0]) : by === "sub" ? (a.sub[f.mode] ?? a.sub[0]) : a[by];
  return (lean && q?.lever?.[lean]) || q;
}
