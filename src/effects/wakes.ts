import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { ST, spec, type Fighter, type World } from "#/sim/index.ts";
import { gain, xyz } from "#/vec.ts";
import { ignite } from "./boat.ts";
import { charging, pace, plunging, soaring } from "./fighters.ts";
import { mains } from "./jets.ts";
import type { Kit } from "./kit.ts";
import { LENGTHS, SHEDS, STREAMERS, TOWED, type Point } from "./streamers.ts";

const WAKE = 13;

const EBB = 0.8;

const RIBBON = 26;

interface Wake {
  core: Point[];
  sides: Point[][];
  tips: Point[][];
  boat: boolean;
  glow: number;
}

export class Wakes {
  private readonly kit: Kit;
  private readonly wakes = new Map<number, Wake>();

  constructor(kit: Kit) {
    this.kit = kit;
  }

  tick(w: World, f: Fighter, a: Actor, tint: V): void {
    let wake = this.wakes.get(a.slot);
    const boat = a.motion.folded === 1 && f.state === ST.morph;
    const fast =
      boat ||
      (f.state === ST.dash && f.stateFrame > 1) ||
      soaring(f) ||
      (f.state === ST.rise && plunging(f)) ||
      (f.state === ST.act && pace(f) > 2) ||
      charging(f) ||
      f.state === ST.step;
    if (!wake)
      this.wakes.set(
        a.slot,
        (wake = { core: [], sides: [[], []], tips: [[], []], boat: false, glow: 0 }),
      );
    if (fast) a.place(w, f, 1);
    if (boat && !wake.boat) ignite(this.kit, f, a, tint);
    wake.boat = boat;
    wake.glow = fast ? 1 : wake.glow * EBB;
    const { form } = spec(f).jet;
    const heft = (f.state === ST.act && f.action?.glide && TOWED[form]) || 1;
    const row = (pts: Point[], at: Vector3 | null, most: number): void => {
      if (!at) return void pts.shift();
      const last = pts.at(-1);
      const gone = last ? at.distanceTo(last) : 0;
      if (gone > 14) pts.length = 0;
      pts.push({ x: at.x, y: at.y, z: at.z, run: (last?.run ?? 0) + gone, heft });
      if (pts.length > most) pts.shift();
    };
    const most = LENGTHS[form] ?? WAKE;
    const from = fast
      ? mains(a.rig.model.nozzles, boat).map((n) =>
          a.rig.bones[n.bone]!.localToWorld(new Vector3(...n.at)),
        )
      : [];
    const core = from.length
      ? from.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(from.length)
      : null;
    wake.sides.forEach((pts, i) => row(pts, from[i] ?? null, most));
    row(wake.core, core, most);
    if (core) SHEDS[form]?.(this.kit, xyz(core), gain([f.vx, f.vy, f.vz], 0.2), tint, w.stage);
    const tip = boat ? a.motion.helm!.hull.tip : null;
    wake.tips.forEach((pts, i) =>
      row(
        pts,
        tip && a.rig.bones["root"]!.localToWorld(new Vector3(tip.x * (i ? -1 : 1), tip.y, tip.z)),
        RIBBON,
      ),
    );
  }

  draw(f: Fighter, a: Actor, tint: V, eye: Vector3): void {
    const wake = this.wakes.get(a.slot);
    if (!wake) return;
    const { kit } = this;
    const { core, sides, tips, glow } = wake;
    if (glow > 0.05)
      STREAMERS[spec(f).jet.form]?.(kit, {
        core,
        sides,
        tint,
        glow: glow * kit.peek.shown(a.slot),
        near: (p) => clamp((eye.distanceTo(p) - 12) / 22, 0, 1),
      });
    const banked = clamp((Math.abs(a.motion.helm?.lean ?? 0) - 0.1) * 2.2, 0, 0.9);
    if (banked)
      for (const pts of tips)
        if (pts.length > 2)
          kit.trails.add(
            pts,
            (t) => 0.1 + t * 0.34,
            kit.sides.tone(f.team, 1.25, 0.4),
            (t) => t ** 1.3 * (1 - t ** 8) * banked,
          );
  }

  forget(slot: number): void {
    this.wakes.delete(slot);
  }

  clear(): void {
    this.wakes.clear();
  }
}
