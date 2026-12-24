import { CARDS, trunk, type ActionDef, type Magazine, type MoveKey } from "../tuning.ts";
import { ST, type Fighter, type World, actionsOf, ammoSlot, burstOf, emit, isFree, spec } from "./state.ts";

const stockAt = (f: Fighter, k: number): Magazine | undefined => actionsOf(spec(f))[k]?.ammo;

export const unloaded = (f: Fighter, a: ActionDef): boolean => {
  const k = ammoSlot(a);
  return stockAt(f, k)?.mode === "hand" && f.ammo[k]! < 1;
};

export function load(w: World, f: Fighter, a: ActionDef): void {
  const k = ammoSlot(a);
  if (f.loading === k + 1) return;
  f.loading = k + 1;
  emit(w, "load", f, 0, a.id);
}

export function regain(f: Fighter, key: MoveKey | "block"): void {
  actionsOf(spec(f)).forEach((a, k) => {
    const d = a?.ammo;
    const n = d?.regain?.[key] ?? d?.regain?.[trunk(key) as MoveKey];
    if (!d || !n || f.ammo[k]! >= d.max) return;
    f.ammo[k] = Math.min(d.max, f.ammo[k]! + n);
    if (f.ammo[k] === d.max) f.reload[k] = 0;
  });
}

const landed = (f: Fighter): boolean => f.st === ST.ground || f.st === ST.land;

export function reloadAll(w: World, f: Fighter): void {
  const rate = burstOf(f)?.reload ?? 1;
  const using = f.act ? ammoSlot(f.act) : -1;
  const away = w.assists.filter((q) => q.owner === f.slot).map((q) => CARDS.get(q.source)!.slot);
  if (f.loading && (f.act || f.mk || !(isFree(f) || f.st === ST.land) || !unloaded(f, actionsOf(spec(f))[f.loading - 1]!))) f.loading = 0;
  actionsOf(spec(f)).forEach((a, k) => {
    const d = a?.ammo;
    if (!d || f.ammo[k]! >= d.max || (k === using && d.mode !== "each") || away.includes(k)) return;
    if (d.mode === "land") {
      if (landed(f)) f.ammo[k] = d.max;
      return;
    }
    if (d.mode === "hand" ? f.loading !== k + 1 : d.mode === "all" && f.ammo[k]! > 0) return;
    if (a.mode?.frames && f.modeLeft > 0) return;
    f.reload[k]! += rate;
    if (f.reload[k]! < d.reload) return;
    f.reload[k] = 0;
    f.ammo[k] = d.mode === "each" ? f.ammo[k]! + 1 : d.max;
    if (d.mode === "hand") emit(w, "load", f, 1, a.id);
  });
}
