import { Vector3 } from "three/webgpu";
import { ST, type Fighter, type World, bySlot, spec } from "../sim/state.ts";
import { groundAt } from "../sim/stage.ts";
import type { Actor } from "./actor.ts";
import { clamp, ease, mix } from "./keys.ts";

type Tip = readonly [at: number, tip: number];

interface Carry {
  by: "spear" | "hands";
  part: string;
  tips: readonly Tip[];
}

export interface Load {
  by: Fighter;
  carry: Carry;
  tip: number;
}

const RELEASE = 14;
const SKEWER = -3.4;
const PALMS = 2.4;

const CARRIES: Record<string, readonly (Carry | null)[]> = {
  "harpoon.deep": [
    null,
    { by: "spear", part: "chest", tips: [[0, 0], [14, 0.05], [40, 0.42]] },
    { by: "spear", part: "chest", tips: [[0, 0.45], [6, 0.7], [12, 1.3], [17, 1.42], [20, 1.05], [22, 0.4]] },
  ],
  "davit.slam": [
    null,
    { by: "hands", part: "waist", tips: [[0, 0], [40, 0.06]] },
    { by: "hands", part: "waist", tips: [[0, 0.1], [12, 1.1], [18, 1.6], [24, 1.7], [28, 0.6]] },
  ],
  "fender.throw": [
    null,
    { by: "hands", part: "waist", tips: [[0, 0], [5, 0.1], [10, 0.8], [15, 1.5], [24, 1.75], [27.5, 2.5], [30, 3.05]] },
  ],
};

const along = (tips: readonly Tip[], t: number): number => {
  const n = tips.findIndex((q) => q[0] >= t);
  if (n < 0) return tips.at(-1)![1];
  if (n === 0) return tips[0]![1];
  const [a, b] = [tips[n - 1]!, tips[n]!];
  return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0]));
};

export function hauled(w: World, f: Fighter): Load | null {
  if (f.st !== ST.stun && f.st !== ST.stagger) return null;
  const by = bySlot(w, f.lastHitBy);
  if (!by || by.mPhase !== 1 || by.team === f.team) return null;
  const carry = CARRIES[`${spec(by).id}.${by.mk}`]?.[by.mStage];
  if (!carry) return null;
  const front = Math.cos(f.yaw - by.yaw);
  return { by, carry, tip: along(carry.tips, by.af) * (front > 0 ? 1 : -1) };
}

const gripOf = (by: Actor, carry: Carry): Vector3 => {
  if (carry.by === "spear") return by.point("blade", [0, 0, SKEWER]);
  const at = by.point("@wristR").add(by.point("@wristL")).multiplyScalar(0.5);
  at.y += PALMS;
  return at;
};

export function haul(w: World, actors: readonly Actor[]): void {
  for (const a of actors) {
    const f = bySlot(w, a.slot);
    const load = f && hauled(w, f);
    const by = load && actors.find((o) => o.slot === load.by.slot);
    if (!f || !load || !by) continue;
    by.place(w, load.by, 1);
    a.place(w, f, 1);
    const { now, tow } = a.motion;
    const gap = gripOf(by, load.carry).sub(a.point(`@${load.carry.part}`));
    if (Math.abs(load.tip) < 0.8) gap.y = Math.max(gap.y, groundAt(w.stage, now.x, now.z, f.y + 3) - now.y);
    tow.carry(now, gap);
    a.to.set(now.x, now.y, now.z);
  }
}

export class Tow {
  x = 0;
  y = 0;
  z = 0;
  tip = 0;
  private from = { x: 0, y: 0, z: 0 };
  private on = 0;
  private left = RELEASE;

  get slack(): number {
    return 1 - ease(this.left / RELEASE);
  }

  tick(load: Load | null, still: boolean): void {
    if (load) {
      this.on = clamp(this.on + 0.2, 0, 1);
      this.tip = load.tip * ease(this.on);
      this.left = 0;
      return;
    }
    this.on = 0;
    if (this.left >= RELEASE || still) return;
    this.left++;
    const k = this.slack;
    Object.assign(this, { x: this.from.x * k, y: this.from.y * k, z: this.from.z * k });
  }

  carry(at: { x: number; y: number; z: number }, gap: Vector3): void {
    const k = ease(this.on);
    for (const c of ["x", "y", "z"] as const) {
      const go = this[c] * (k - 1) + gap[c] * k;
      at[c] += go;
      this[c] += go;
      this.from[c] = this[c];
    }
  }

  drop(): void {
    this.left = RELEASE;
    this.on = 0;
    this.x = this.y = this.z = this.tip = 0;
  }
}
