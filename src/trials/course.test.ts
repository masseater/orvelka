import { describe, expect, test } from "vite-plus/test";
import { atan2, len2, wrap } from "#/math.ts";
import { MACHINES, isMelee, type MeleeKey } from "#/tuning/index.ts";
import { rig, type Rig } from "./drive.ts";
import { SCENES, place, type Scene } from "./strings.ts";

const PRESS: Partial<Record<MeleeKey, string>> = { n: "5B", f: "8B", s: "6B" };
const ROOTS = MACHINES.flatMap((m, i) =>
  (["n", "f", "s"] as const)
    .filter((k) => {
      const d = m.melee[k];
      return isMelee(d) && d.stages.some((s) => s.path);
    })
    .map((k): [name: string, machine: number, k: MeleeKey] => [`${m.id}.${k}`, i, k]),
);
const scene = (name: string): Scene => SCENES.find((s) => s.name === name)!;

interface Swung {
  near: number;
  skew: number;
}

function swung(machine: number, k: MeleeKey, at: Scene): Swung {
  const r: Rig = rig([machine, null, 5, 5], { burst: 0 });
  const [me, foe] = place(r, at, 20);
  const out: Swung = { near: Infinity, skew: 0 };
  const d = MACHINES[machine]!.melee[k];
  if (!isMelee(d)) return out;
  r.play([`${PRESS[k]!} 5*5 ${"5B 5*5 ".repeat(24)}`], 0, (w) => {
    const s = me.meleeKey === k && me.meleePhase === 1 ? d.stages[me.meleeStage] : undefined;
    if (!s?.path) return;
    const gap = len2(foe.x - me.x, foe.z - me.z);
    if (s.path.way !== "through" && s.path.way !== "over" && Math.abs(me.y - foe.y) < 12)
      out.near = Math.min(out.near, gap);
    if (!s.far && w.events.some((e) => e.t === "hit" && e.a === me.slot))
      out.skew = Math.max(out.skew, Math.abs(wrap(atan2(foe.x - me.x, foe.z - me.z) - me.yaw)));
  });
  return out;
}

describe("段の通り道", () => {
  for (const [name, machine, k] of ROOTS) {
    test(`${name} は、壁ぎわでも敵へ重ならず、当たる瞬間に敵を向く`, () => {
      for (const at of ["平地", "背が壁", "角", "場の端"]) {
        const { near, skew } = swung(machine, k, scene(at));
        expect([at, near > 5.5, skew < 0.05]).toEqual([at, true, true]);
      }
    });
  }
});
