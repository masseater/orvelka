import { running, seam, type Exit } from "#/links.ts";
import { lin, type V } from "#/render/index.ts";
import { aimedAt, alive, bySlot, type Fighter, type SimEvent, type World } from "#/sim/index.ts";
import { CARDS, SYSTEM, derived, type MoveCard } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

type Tie = Exit | "on";

export const HUES: Record<Tie, V> = {
  leave: lin(0x46c79d),
  enter: lin(0x9b51f0),
  fall: lin(0xf2a900),
  on: lin(0xf1e9da),
};
const HEART = 9;

export class Seams {
  private readonly last = new Map<number, { card: MoveCard; at: number }>();

  hear(w: World, { t, a, s, v }: SimEvent): Tie | null {
    const last = this.last.get(a);
    if (!last) return null;
    const ago = w.frame - last.at;
    if (t === "cancel") return ago > 1 ? null : (seam(last.card, CARDS.get(s)!) ?? "on");
    if (t === "charge" && ago <= 1) {
      const to = CARDS.get(s);
      return to && to !== last.card && derived(to) && seam(last.card, to) === "enter"
        ? "enter"
        : null;
    }
    return (t === "step" && ago <= 1) ||
      (t === "morph" && v && ago <= 1) ||
      (t === "jump" && (v === 1 || v === 2) && ago <= SYSTEM.input.hopSettled + 2)
      ? "leave"
      : null;
  }

  tick(w: World): void {
    for (const f of w.fighters) {
      const card = running(f);
      if (card) this.last.set(f.slot, { card, at: w.frame });
    }
  }

  clear(): void {
    this.last.clear();
  }
}

function heading(w: World, f: Fighter, tie: Tie): V {
  if (tie === "fall") return [0, -1, 0];
  const foe = bySlot(w, aimedAt(f));
  const [x, y, z] =
    tie === "enter" && foe && alive(foe)
      ? [foe.x - f.x, foe.y - f.y, foe.z - f.z]
      : [f.vx, f.vy, f.vz];
  const d = Math.hypot(x, y, z);
  return d > 0.1 ? [x / d, y / d, z / d] : [Math.sin(f.yaw), 0, Math.cos(f.yaw)];
}

export function mark(kit: Kit, w: World, f: Fighter, tie: Tie): void {
  const color = HUES[tie];
  const way = heading(w, f, tie);
  const [x, y, z] = [f.x, f.y + HEART, f.z];
  const down = tie === "fall";
  for (const k of [0, 1])
    kit.glows.add(GLOW.disc, {
      at: [x - way[0] * 5 * k, y - way[1] * 7 * k, z - way[2] * 5 * k],
      vel: [way[0] * 0.5, way[1] * 0.9, way[2] * 0.5],
      normal: way,
      size: down ? 6.5 : 5 - k * 1.6,
      grow: down ? 0.5 : 1.25 - k * 0.5,
      color,
      alpha: 1,
      life: 12,
      delay: k * 3,
      hold: 0.98,
      spin: 0,
    });
  for (let i = 0; i < (down ? 12 : 8); i++)
    kit.glows.add(GLOW.streak, {
      at: [x + kit.r(4), y + kit.r(7), z + kit.r(4)],
      vel: [-way[0] * 0.9, -way[1] * 1.3, -way[2] * 0.9],
      size: 0.2,
      color,
      life: 13,
      drag: 0.9,
      stretch: 6,
      hold: 0.98,
    });
}
