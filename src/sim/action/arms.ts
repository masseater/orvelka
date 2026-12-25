import { ST, spec, type Fighter } from "#/sim/state.ts";
import type { ActionDef, Lever, MeleeDef, MeleeKey, Weapon } from "#/tuning/index.ts";

export type Trigger = Weapon | "melee";

const SWING: Record<Lever, MeleeKey> = { fore: "f", side: "s", back: "b" };

export function armOf(f: Fighter, by: Trigger, lean?: Lever): ActionDef | MeleeDef | undefined {
  const { actions: a, melee, morph } = spec(f);
  const own =
    f.state === ST.morph ? morph?.arms[by as keyof NonNullable<typeof morph>["arms"]] : undefined;
  if (own) return own;
  if (by === "melee") return melee[lean ? SWING[lean] : "n"];
  const arm = a[by];
  const q = arm && "length" in arm ? (arm[f.mode] ?? arm[0]) : arm;
  return (lean && q && "lever" in q && q.lever?.[lean]) || q;
}
