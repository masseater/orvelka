import {
  CARDS,
  actionsOf,
  trunk,
  type ActionDef,
  type Magazine,
  type MoveKey,
} from "#/tuning/index.ts";
import { isFree } from "./condition.ts";
import { undocked } from "./form.ts";
import { ST, ammoSlot, burstOf, emit, spec, type Fighter, type World } from "./state.ts";

const magazineAt = (f: Fighter, k: number): Magazine | undefined => actionsOf(spec(f))[k]?.ammo;

export const isLoaded = (f: Fighter, a: ActionDef): boolean => {
  const k = ammoSlot(a);
  return !undocked(f, a) && (magazineAt(f, k) === undefined || f.ammo[k]! >= 1);
};

export const needsLoading = (f: Fighter, a: ActionDef): boolean => {
  const k = ammoSlot(a);
  return magazineAt(f, k)?.mode === "hand" && f.ammo[k]! < 1;
};

export function startLoading(w: World, f: Fighter, a: ActionDef): void {
  const k = ammoSlot(a);
  if (f.loading === k + 1) return;
  f.loading = k + 1;
  emit(w, "load", f, 0, a.id);
}

export function regainAmmo(f: Fighter, key: MoveKey | "block"): void {
  actionsOf(spec(f)).forEach((a, k) => {
    const d = a?.ammo;
    const n = d?.regain?.[key] ?? d?.regain?.[trunk(key) as MoveKey];
    if (!d || !n || f.ammo[k]! >= d.max) return;
    f.ammo[k] = Math.min(d.max, f.ammo[k]! + n);
    if (f.ammo[k] === d.max) f.reload[k] = 0;
  });
}

const onGround = (f: Fighter): boolean => f.state === ST.ground || f.state === ST.land;

export function reloadAll(w: World, f: Fighter): void {
  const rate = burstOf(f)?.reload ?? 1;
  const using = f.action ? ammoSlot(f.action) : -1;
  const away = [...w.assists, ...w.shots.filter((q) => q.bearer >= 0 && q.spec.cling !== "foe")]
    .filter((q) => q.owner === f.slot)
    .map((q) => CARDS.get(q.source)!.slot);
  if (
    f.loading &&
    (f.action ||
      f.meleeKey ||
      !(isFree(f) || f.state === ST.land) ||
      !needsLoading(f, actionsOf(spec(f))[f.loading - 1]!))
  )
    f.loading = 0;
  actionsOf(spec(f)).forEach((a, k) => {
    const d = a?.ammo;
    if (!d || f.ammo[k]! >= d.max || (k === using && d.mode !== "each") || away.includes(k)) return;
    if (d.mode === "land") {
      if (onGround(f)) f.ammo[k] = d.max;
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

export function loadAmmo(f: Fighter, start: boolean): void {
  actionsOf(spec(f)).forEach((a, i) => {
    f.ammo[i] = a?.ammo ? (start && a.ammo.start !== undefined ? a.ammo.start : a.ammo.max) : 0;
    f.reload[i] = 0;
  });
  f.loading = 0;
}
