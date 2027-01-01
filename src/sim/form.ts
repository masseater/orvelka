import { actionsOf, type ActionDef } from "#/tuning/index.ts";
import { emit, spec, type Fighter, type World } from "./state.ts";

export function takeForm(w: World, f: Fighter, form: number, frames = 0): void {
  f.modeLeft = frames;
  f.mode = form;
  emit(w, "mode", f, form);
}

const senderOf = (f: Fighter): ActionDef | undefined =>
  f.modeLeft > 0
    ? actionsOf(spec(f)).find((a) => a?.mode?.recall && a.mode.set === f.mode)
    : undefined;

export const undocked = (f: Fighter, a: ActionDef): boolean =>
  a.docks === "wait" && senderOf(f) !== undefined;

export function recall(w: World, f: Fighter): void {
  const sender = senderOf(f);
  if (!sender) return;
  for (const s of w.shots)
    if (s.owner === f.slot && s.source === sender.id && s.spec.kind === "drone") s.dead = 1;
  takeForm(w, f, 0);
}

export function wearForm(w: World, f: Fighter): void {
  if (f.modeLeft > 1) f.modeLeft--;
  else if (senderOf(f)) recall(w, f);
  else if (f.modeLeft) takeForm(w, f, 0);
}
