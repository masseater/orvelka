import type { Deed } from "./perform.ts";
import type { Channel, Part, Pose } from "./pose.ts";
import { put } from "./posing.ts";

const HELD: readonly Channel[] = [
  "py",
  "pz",
  "px",
  "Lx",
  "Lz",
  "Lp",
  "Lk",
  "Rx",
  "Rz",
  "Rp",
  "Rk",
  "Lh",
  "Lb",
  "La",
  "Ls",
  "Lt",
  "Rh",
  "Rb",
  "Ra",
  "Rs",
  "Rt",
];

export class Anchor {
  private key = "";
  private held: Part = {};

  tick(goal: Pose, deed: Deed | null, grounded: boolean): void {
    const key = deed?.rooted ? `${deed.key}${+grounded}` : "";
    if (key && key !== this.key) this.held = Object.fromEntries(HELD.map((c) => [c, goal[c]]));
    if (key) put(goal, this.held);
    this.key = key;
  }
}
