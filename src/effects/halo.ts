import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Actor } from "#/motion/index.ts";
import { spec, type Fighter, type World } from "#/sim/index.ts";
import { actionsOf } from "#/tuning/index.ts";
import { gain, xyz } from "#/vec.ts";
import type { Kit } from "./kit.ts";

const TIERS = [
  { r: 0.82, at: [-0.52, 0.52] },
  { r: 1.72, at: [0] },
  { r: 3.06, at: [0] },
] as const;
const LAMP = [1, 0.72, 0.36] as const;

const stock = (f: Fighter): number => {
  const main = spec(f).actions.main[f.mode] ?? spec(f).actions.main[0]!;
  return main.ammo ? f.ammo[actionsOf(spec(f)).indexOf(main)]! / main.ammo.max : 0;
};

export function halo(kit: Kit, w: World, f: Fighter, a: Actor): void {
  const [left, held] = [stock(f), Math.min(1, f.input.shotHold / spec(f).charge.shot)];
  const pulse = held === 1 ? 0.8 + 0.2 * Math.sin(w.frame * 0.5) : 1;
  const lens = a.rig.bones["lens"]!.matrixWorld;
  const [east, north] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0)].map((v) =>
    xyz(v.transformDirection(lens)),
  );
  TIERS.forEach(({ r, at }, n) => {
    const [stored, lit] = [left, held].map((k) => clamp(k * TIERS.length - n, 0, 1)) as [
      number,
      number,
    ];
    const alpha = Math.max(0.4 * stored, lit * pulse);
    if (alpha < 0.03) return;
    for (const z of at)
      kit.loop(
        xyz(a.point("@lens", [0, 0, z])),
        east!,
        north!,
        r,
        0.12 + 0.14 * lit,
        gain([...LAMP], 1.2 + 2 * lit),
        alpha,
      );
  });
}
