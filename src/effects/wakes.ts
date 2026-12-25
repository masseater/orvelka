import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { ST, type Fighter, type World } from "#/sim/index.ts";
import { gain } from "#/vec.ts";
import { ignite } from "./boat.ts";
import { charging, pace, plunging, soaring } from "./fighters.ts";
import type { Kit } from "./kit.ts";

const WAKE = 13;

const EBB = 0.8;

const RIBBON = 26;

type Point = { x: number; y: number; z: number };

interface Wake {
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

  tick(w: World, f: Fighter, a: Actor): void {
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
      this.wakes.set(a.slot, (wake = { sides: [[], []], tips: [[], []], boat: false, glow: 0 }));
    if (fast) a.place(w, f, 1);
    if (boat && !wake.boat) ignite(this.kit, f, a);
    wake.boat = boat;
    wake.glow = fast ? 1 : wake.glow * EBB;
    const row = (pts: Point[], at: Point | null, most: number): void => {
      if (!at) return void pts.shift();
      const last = pts.at(-1);
      if (last && Math.hypot(at.x - last.x, at.y - last.y, at.z - last.z) > 14) pts.length = 0;
      pts.push({ x: at.x, y: at.y, z: at.z });
      if (pts.length > most) pts.shift();
    };
    const back = a.rig.model.nozzles
      .filter((n) => n.group === "back" && !!n.craft === boat)
      .sort((p, q) => q.r - p.r);
    wake.sides.forEach((pts, i) => {
      const n = back[i];
      row(pts, n && fast ? a.rig.bones[n.bone]!.localToWorld(new Vector3(...n.at)) : null, WAKE);
    });
    const tip = boat ? a.motion.helm!.hull.tip : null;
    wake.tips.forEach((pts, i) =>
      row(
        pts,
        tip && a.rig.bones["root"]!.localToWorld(new Vector3(tip.x * (i ? -1 : 1), tip.y, tip.z)),
        RIBBON,
      ),
    );
  }

  draw(f: Fighter, a: Actor, tint: V): void {
    const wake = this.wakes.get(a.slot);
    if (!wake) return;
    const { trails, sides } = this.kit;
    const { sides: jets, tips, glow } = wake;
    if (glow > 0.05)
      for (const pts of jets)
        if (pts.length > 2)
          trails.add(
            pts,
            (t) => 0.08 + t * 0.5,
            gain(tint, 2.1),
            (t) => t ** 1.6 * 0.62 * glow,
          );
    const banked = clamp((Math.abs(a.motion.helm?.lean ?? 0) - 0.1) * 2.2, 0, 0.9);
    if (banked)
      for (const pts of tips)
        if (pts.length > 2)
          trails.add(
            pts,
            (t) => 0.1 + t * 0.34,
            sides.tone(f.team, 1.25, 0.4),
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
