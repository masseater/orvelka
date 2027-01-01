import { bySlot, emit, type Assist, type Shot, type World } from "#/sim/state.ts";
import { SYSTEM } from "#/tuning/index.ts";

export function dismiss(w: World, q: Assist, gone: Exclude<Assist["gone"], "">): void {
  if (q.state === "go") return;
  q.state = "go";
  q.stateFrame = 0;
  q.gone = gone;
  emit(
    w,
    "leave",
    bySlot(w, q.owner)!,
    gone === "done" ? 0 : gone === "broken" ? 1 : 2,
    `${q.source}|${q.spec.unit}`,
    q.id,
    { x: q.x, y: q.y + SYSTEM.body.center, z: q.z },
  );
}

export function hurtAssist(w: World, q: Assist, dmg: number): void {
  if (q.state !== "work") return;
  q.hp -= dmg;
  if (q.hp <= 0) dismiss(w, q, "broken");
}

export function hurtShot(w: World, q: Shot, dmg: number): void {
  if (q.dead || q.hp <= 0) return;
  q.hp -= dmg;
  if (q.hp > 0) return;
  q.dead = 1;
  emit(w, "fizzle", null, 0, q.spec.look, q.owner, q);
}
