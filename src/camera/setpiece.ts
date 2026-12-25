import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { mix } from "#/motion/index.ts";
import { alive, groundAt, segmentHit, type Fighter } from "#/sim/index.ts";
import type { ActionDef, Stage } from "#/tuning/index.ts";
import type { Board, Cut, Drift, When } from "./board-kit.ts";
import { boardOf } from "./boards.ts";
import type { Take } from "./camera.ts";
import type { CameraCue } from "./cue-kit.ts";

const RAD = Math.PI / 180;
const CHEST = 11;
const FOLLOW = 0.28;
const CLEAR = 1.6;
const OPEN = 0.96;
const NARROW = 0.55;
const WIDE = 16 / 9;
export const SHORTEST = 10;
export const HANDOVER = 10;
const HOME: CameraCue = {
  from: 0,
  to: 2,
  ease: 0,
  dolly: 0.8,
  orbit: 24,
  rise: -8,
  back: 22,
};

const at = (d: Drift | undefined, u: number): number =>
  d === undefined ? 0 : typeof d === "number" ? d : mix(d[0], d[1], u);

const due = (w: When, reach: number): number => (typeof w === "number" ? w : w(reach));

export class Setpiece {
  private deed: ActionDef | null = null;
  private slot = -1;
  private frame = 0;
  private last = 0;
  private cut: Cut | null = null;
  private index = -1;
  private from = 0;
  private end = 0;
  private side = 1;
  private yaw = 0;
  private homing = 0;
  private home: CameraCue = HOME;
  private readonly past = new Vector3();
  private readonly foe = new Vector3();
  private readonly eye = new Vector3();
  private readonly look = new Vector3();

  get on(): boolean {
    return this.cut !== null;
  }

  get cue(): CameraCue | undefined {
    return this.homing > 0 ? this.home : undefined;
  }

  reset(): void {
    this.deed = null;
    this.cut = null;
    this.index = -1;
    this.homing = 0;
  }

  tick(stage: Stage, f: Fighter, t: Fighter | undefined): void {
    this.homing--;
    const board = f.action && boardOf(f.action);
    if (!board) return this.leave();
    if (this.deed !== f.action || this.slot !== f.slot || f.moveFrame < this.last - HANDOVER) {
      this.reset();
      this.deed = f.action;
      this.slot = f.slot;
      this.frame = f.moveFrame;
    }
    this.last = this.frame;
    this.frame = f.moveFrame;
    if (this.index >= board.cuts.length) return;
    const seen = !!t && alive(t);
    this.past.copy(this.foe);
    if (seen) this.foe.lerp(this.eye.set(t.x, t.y, t.z), this.cut ? FOLLOW : 1);
    const reach = seen ? Math.hypot(t.x - f.x, t.y - f.y, t.z - f.z) : 0;
    const back = Math.min(due(board.back, reach), f.action!.total - HANDOVER);
    if (this.frame >= back) return this.finish(board);
    const next = board.cuts.findLastIndex((c, i) => {
      if (i <= this.index) return false;
      const from = due(c.from, reach);
      return from <= this.frame && (c.on === "own" || (seen && back - from >= SHORTEST));
    });
    if (next < 0) return;
    this.cut = board.cuts[next]!;
    this.index = next;
    this.last = this.from = this.frame;
    const then = board.cuts[next + 1];
    this.end = then ? Math.min(back, due(then.from, reach)) : back;
    if (seen) {
      this.past.copy(this.foe.set(t.x, t.y, t.z));
      this.yaw = Math.atan2(t.x - f.x, t.z - f.z);
    } else if (!next) this.yaw = f.yaw;
    this.side = this.freer(stage, this.cut.on === "own" ? this.eye.set(f.x, f.y, f.z) : this.foe);
  }

  private finish(board: Board): void {
    this.cut = null;
    this.index = board.cuts.length;
    this.homing = 2;
    this.home = { ...HOME, ...board.home };
  }

  private leave(): void {
    this.deed = null;
    this.cut = null;
    this.index = -1;
  }

  subject(own: Vector3): Vector3 {
    return this.cut?.on === "foe" ? this.foe : own;
  }

  take(alpha: number, own: Vector3, stage: Stage, aspect: number): Take | null {
    const { cut } = this;
    if (!cut) return null;
    const u = clamp(
      (mix(this.last, this.frame, alpha) - this.from) / Math.max(1, this.end - this.from),
      0,
      1,
    );
    const k = 1 - (1 - u) ** (cut.rush ?? 1);
    const pivot = cut.on === "own" ? own : this.look.lerpVectors(this.past, this.foe, alpha);
    const { eye, look } = this;
    this.place(eye, pivot, cut, k, this.side);
    eye.y = Math.max(eye.y, groundAt(stage, eye.x, eye.z, pivot.y + CHEST) + CLEAR);
    const yaw = Math.atan2(pivot.x - eye.x, pivot.z - eye.z);
    const aside = at(cut.aside, k) * this.side;
    look.set(
      pivot.x + Math.cos(yaw) * aside,
      pivot.y + at(cut.look, k),
      pivot.z - Math.sin(yaw) * aside,
    );
    const lens = Math.tan((at(cut.fov, k) * RAD) / 2);
    return {
      eye,
      look,
      fov: (2 * Math.atan(lens * Math.max(1, WIDE / aspect) ** NARROW)) / RAD,
      roll: at(cut.roll, k) * this.side,
    };
  }

  private place(eye: Vector3, pivot: Vector3, cut: Cut, k: number, side: number): void {
    const o = this.yaw + at(cut.turn, k) * side * RAD;
    const far = at(cut.far, k);
    eye.set(pivot.x - Math.sin(o) * far, pivot.y + at(cut.high, k), pivot.z - Math.cos(o) * far);
  }

  private freer(stage: Stage, { x, y, z }: Vector3): number {
    const pivot = new Vector3(x, y, z);
    const eye = new Vector3();
    const open = (side: number): number =>
      Math.min(
        ...[0, 1].map((k) => {
          this.place(eye, pivot, this.cut!, k, side);
          const t = segmentHit(stage, x, y + CHEST, z, eye.x, Math.max(eye.y, y + 1), eye.z);
          return t < 0 ? 1 : t;
        }),
      );
    const first = open(1);
    return first < OPEN && open(-1) > first + 0.1 ? -1 : 1;
  }
}
