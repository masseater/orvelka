import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { REVERSE, type Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import type { Fighter, World } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

const COIL = { from: 2.9, gap: 1.9, wide: 1 } as const;
const DRUM = {
  at: [0, 0.56, -0.8],
  out: [0, -0.1, -0.995],
  r: 1.86,
  wider: 0.66,
  from: 2,
  gap: 0.6,
};

export function wound(kit: Kit, w: World, f: Fighter, a: Actor, mode: number): void {
  if (!mode) return;
  a.place(w, f, 1);
  const at = xyz(a.point("@barrel"));
  const up = new Vector3(0, 1, 0).transformDirection(a.rig.bones["waist"]!.matrixWorld);
  const tone = kit.sides.tone(f.team, 1.3, 0.35);
  const loose = mode === REVERSE;
  kit.glows.add(GLOW.disc, {
    at,
    normal: xyz(up),
    size: loose ? 3 : 9,
    grow: loose ? 2.1 : -0.62,
    color: tone,
    alpha: 0.9,
    life: loose ? 13 : 11,
    spin: loose ? 0.2 : -0.25,
    hold: 0.9,
  });
  kit.glows.add(GLOW.star, {
    at,
    size: loose ? 9 : 5 + mode,
    color: kit.sides.tone(f.team, 5, 0.5),
    life: 6,
    hold: 0.4,
    front: 4,
  });
  for (let i = 0; i < (loose ? 26 : 10 + mode * 4); i++) {
    const q = kit.r(Math.PI);
    const [s, c] = [Math.sin(q), Math.cos(q)];
    const v = kit.r(2.2, 1.1) * (loose ? 1.3 : 1);
    kit.glows.add(GLOW.streak, {
      at: [at[0] + s * 2, at[1] + kit.r(0.8), at[2] + c * 2],
      vel: [f.vx * 0.6 + c * v + s * 0.4 * v, kit.r(0.3, -0.1), f.vz * 0.6 - s * v + c * 0.4 * v],
      size: 0.2,
      color: i % 3 ? [6, 3.4, 1.2] : tone,
      life: kit.r(22, 12),
      drag: 0.9,
      stretch: 3,
      fall: 0.02,
      hold: 0.7,
    });
  }
  kit.lamps.flash(
    [at[0], at[1] + 6, at[2]],
    kit.sides.rgb(f.team),
    loose ? 260 : 120 + 40 * mode,
    7,
  );
}

export function coil(kit: Kit, w: World, f: Fighter, a: Actor, load: number): void {
  if (load < 0.05 || f.mode === REVERSE || (a.rig.model.craft && f.fold)) return;
  const turn = (along: number, angle: number): V =>
    xyz(
      a.point("@gun", [
        Math.cos(angle) * COIL.wide - 0.38,
        -along,
        Math.sin(angle) * COIL.wide - 1.31,
      ]),
    );
  const tone = kit.sides.tone(f.team, 1.5, 0.35);
  const house = a.rig.bones["house"]!.matrixWorld;
  const [east, north] = [new Vector3(1, 0, 0), new Vector3(0, 0.995, -0.1)].map((v) =>
    xyz(v.transformDirection(house)),
  );
  for (let n = 0; n < 3; n++) {
    const k = clamp(load - n, 0, 1);
    if (k < 0.05) continue;
    const out = DRUM.from - n * DRUM.gap;
    kit.loop(
      xyz(a.point("@house", [0, 1, 2].map((i) => DRUM.at[i]! + DRUM.out[i]! * out) as V)),
      east!,
      north!,
      DRUM.r + n * DRUM.wider,
      0.17 * k,
      tone,
      0.95,
    );
    const from = w.frame * 0.09 + n * 2.1;
    const pts = Array.from({ length: 25 }, (_, i) => {
      const [x, y, z] = turn(
        COIL.from + n * COIL.gap + (i / 24) * 0.9,
        from + (i / 24) * Math.PI * 4 * k,
      );
      return { x, y, z };
    });
    kit.trails.add(
      pts,
      () => 0.13 * k,
      tone,
      (t) => 0.95 * Math.sin(t * Math.PI) ** 0.4,
    );
  }
}
