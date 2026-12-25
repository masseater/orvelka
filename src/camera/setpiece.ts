import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { mix } from "#/motion/index.ts";
import { ST, alive, bySlot, lastShotOf, type Fighter, type Shot, type World } from "#/sim/index.ts";
import { SYSTEM, type ActionDef, type ShotSpec, type Spawn, type Stage } from "#/tuning/index.ts";
import type { Board, Cut } from "./board-kit.ts";
import { boardOf } from "./boards.ts";
import type { Take } from "./camera.ts";
import type { CameraCue } from "./cue-kit.ts";
import { roomier } from "./frame.ts";
import { besideFor, drifted, perchFor, settle, sideFor, type Perch } from "./vantage.ts";

const RAD = Math.PI / 180;
const FOLLOW = 0.28;
const NARROW = 0.55;
const WIDE = 16 / 9;
const SHORTEST = 10;
export const HANDOVER = 10;
export const FIRED = 5;
const LEAD = 12;
const NEARING = 34;
export const AFTER = 20;
const SLOWED = 0.85;
const REST: Perch = { side: 1, turn: 0, near: 1, lift: 0 };
const HOME: CameraCue = {
  from: 0,
  to: 2,
  ease: 0,
  dolly: 0.8,
  orbit: 24,
  rise: -8,
  back: 22,
};
const WATCH: CameraCue = { ...HOME, dolly: 1.4, rise: -6, fov: -28, focus: 0.9 };
const CLOSE: CameraCue = {
  from: 0,
  to: 2,
  ease: 44,
  back: 34,
  orbit: 20,
  rise: -12,
  focus: 0.9,
  fill: 0.37,
};
const closeUp = (gap: number): CameraCue => ({ ...CLOSE, dolly: clamp(gap / 62, 1.3, 2.3) });
const REELING: ReadonlySet<number> = new Set([ST.stagger, ST.stun, ST.knock]);

interface Due {
  deed: ActionDef;
  shot: ShotSpec;
  foe: number;
  close: Board["close"];
  cue?: CameraCue;
}

type Closer = Pick<Spawn, "at" | "shot" | "over">;

export function closerOf({ spawns = [] }: ActionDef): Closer | undefined {
  for (const q of spawns) {
    const last = q.shot.child?.last;
    if (q.shot.freeze) return q;
    if (last?.freeze) return { at: q.at + lastShotOf(q.shot), shot: last };
  }
  return undefined;
}
const firesIn = ({ spec, age, dead }: Shot, closer: ShotSpec): number => {
  if (dead) return Infinity;
  if (spec === closer) return 0;
  return spec.child?.last === closer ? lastShotOf(spec) - age : Infinity;
};

export class Setpiece {
  private deed: ActionDef | null = null;
  private slot = -1;
  private frame = 0;
  private last = 0;
  private cut: Cut | null = null;
  private index = -1;
  private from = 0;
  private end = 0;
  private perch = REST;
  private yaw = 0;
  private lands = Infinity;
  private landed = false;
  private seen: [gap: number, frame: number] | null = null;
  private homing = 0;
  private home = HOME;
  private due: Due | null = null;
  private readonly past = new Vector3();
  private readonly foe = new Vector3();
  private readonly eye = new Vector3();
  private readonly look = new Vector3();

  get cue(): CameraCue | undefined {
    return this.homing > 0 ? this.home : undefined;
  }

  reset(): void {
    this.leave();
    this.homing = 0;
    this.due = null;
  }

  tick(w: World, f: Fighter, t: Fighter | undefined): void {
    this.homing--;
    if (this.homing <= 0) this.await(w, f);
    const a = f.action;
    const board = a && boardOf(a);
    if (!board) return this.leave();
    if (this.deed !== a || this.slot !== f.slot || f.moveFrame < this.last - HANDOVER) {
      this.reset();
      this.deed = a;
      this.slot = f.slot;
      this.frame = f.moveFrame;
    }
    this.last = this.frame;
    this.frame = f.moveFrame;
    if (this.index >= board.cuts.length) return;
    const mark = t && alive(t) ? t : undefined;
    this.past.copy(this.foe);
    if (mark) {
      this.foe.lerp(this.eye.set(mark.x, mark.y, mark.z), this.cut ? FOLLOW : 1);
      this.foresee(w, f, mark);
    }
    const free = a.total - HANDOVER;
    const closer = closerOf(a);
    const landed = Math.ceil(this.lands) + AFTER;
    const [enters, back] =
      closer && board.back === undefined
        ? [Math.max(closer.at + FIRED, this.lands - LEAD), Math.min(free, landed)]
        : [Infinity, Math.min(free, board.back ?? free)];
    if (this.frame >= back) {
      if (closer && mark && board.back !== undefined)
        this.due = { deed: a, shot: closer.shot, foe: mark.slot, close: board.close };
      return this.finish(board, HOME, 2);
    }
    if (closer && this.frame >= closer.at + FIRED && landed > free && !this.receiving(board))
      return this.finish(board, this.beside(w.stage, f, WATCH), Math.max(2, back - this.frame));
    const begins = (c: Cut): number => c.from ?? enters;
    const next = board.cuts.findLastIndex(
      (c, i) =>
        i > this.index &&
        begins(c) <= this.frame &&
        (c.on === "own" || (mark && back - begins(c) >= SHORTEST)),
    );
    if (next < 0) return;
    this.cut = board.cuts[next]!;
    const then = board.cuts[next + 1];
    this.end = then ? Math.min(back, begins(then)) : back;
    this.enter(w.stage, f, mark, board, next);
  }

  private await(w: World, f: Fighter): void {
    const { due } = this;
    if (!due) return;
    const mark = bySlot(w, due.foe);
    const free = (!f.action || f.action === due.deed) && !f.meleeKey && !REELING.has(f.state);
    if (!mark || !free || f.target !== due.foe) {
      this.due = null;
      return;
    }
    const mine = w.shots.filter((s) => s.owner === f.slot);
    const wait = Math.min(...mine.map((s) => firesIn(s, due.shot)));
    const landed = mark.hitstop > 0 && (wait === Infinity || mark.yellowLock > 0);
    if (landed || wait === Infinity) this.due = null;
    if (!landed && (wait > NEARING || !REELING.has(mark.state))) return;
    this.foe.set(mark.x, mark.y, mark.z);
    const gap = Math.hypot(mark.x - f.x, mark.z - f.z);
    this.home = due.cue ??= this.beside(w.stage, f, { ...closeUp(gap), ...due.close?.(gap) });
    this.homing = landed ? AFTER : 1;
  }

  private beside(stage: Stage, f: Fighter, cue: CameraCue): CameraCue {
    const { foe, perch } = this;
    const [own, yaw] = [new Vector3(f.x, f.y, f.z), Math.atan2(foe.x - f.x, foe.z - f.z)];
    const orbit = besideFor({ stage, yaw }, own, foe, perch.side);
    return { ...cue, orbit, side: perch.side };
  }

  private receiving(board: Board): boolean {
    return board.back !== undefined || this.cut?.from === undefined;
  }

  private foresee(w: World, f: Fighter, t: Fighter): void {
    const q = closerOf(f.action!);
    if (!q || this.landed) return;
    if (this.frame < q.at) {
      this.lands = q.at + (q.over ?? Math.hypot(t.x - f.x, t.z - f.z)) / q.shot.speed;
      return;
    }
    const s = w.shots.find((o) => !o.dead && o.owner === f.slot && o.spec === q.shot);
    if (!s || t.hitstop > 0) {
      this.landed = this.seen !== null;
      if (this.landed) this.lands = this.frame;
      return;
    }
    const { hurt, height } = SYSTEM.body;
    const rise = clamp(s.y, t.y + hurt, t.y + height - hurt) - s.y;
    const gap = Math.max(0, Math.hypot(t.x - s.x, rise, t.z - s.z) - q.shot.radius - hurt);
    this.seen ??= [gap, this.frame];
    const [first, since] = this.seen;
    const pace = this.frame > since ? (first - gap) / (this.frame - since) : q.shot.speed;
    this.lands = this.frame + gap / Math.max(pace, q.shot.speed * SLOWED);
  }

  private enter(
    stage: Stage,
    f: Fighter,
    t: Fighter | undefined,
    { cuts }: Board,
    next: number,
  ): void {
    const own = new Vector3(f.x, f.y, f.z);
    const first = this.index < 0;
    this.index = next;
    this.last = this.from = this.frame;
    if (t) {
      this.past.copy(this.foe.set(t.x, t.y, t.z));
      this.yaw = Math.atan2(t.x - f.x, t.z - f.z);
    } else if (first) this.yaw = f.yaw;
    const { yaw } = this;
    const cut = this.cut!;
    const side = first ? sideFor({ stage, yaw }, cuts, own, t ? this.foe : null) : this.perch.side;
    this.perch = perchFor({ stage, yaw, cut, pivot: cut.on === "own" ? own : this.foe }, side);
  }

  private finish(board: Board, home: CameraCue, ticks: number): void {
    this.cut = null;
    this.index = board.cuts.length;
    this.homing = ticks;
    this.home = home.side ? home : { ...home, side: this.perch.side };
  }

  private leave(): void {
    this.deed = null;
    this.cut = null;
    this.index = -1;
    this.lands = Infinity;
    this.landed = false;
    this.seen = null;
  }

  get victim(): Vector3 | null {
    return this.cut?.on === "foe" ? this.foe : null;
  }

  subject(own: Vector3): Vector3 {
    return this.victim ?? own;
  }

  take(alpha: number, own: Vector3, stage: Stage, aspect: number): Take | null {
    const { cut, perch, yaw } = this;
    if (!cut) return null;
    const u = clamp(
      (mix(this.last, this.frame, alpha) - this.from) / Math.max(1, this.end - this.from),
      0,
      1,
    );
    const k = 1 - (1 - u) ** (cut.rush ?? 1);
    const pivot = cut.on === "own" ? own : this.look.lerpVectors(this.past, this.foe, alpha);
    const { eye, look } = this;
    settle(eye, { stage, pivot, yaw, cut }, k, perch);
    const facing = Math.atan2(pivot.x - eye.x, pivot.z - eye.z);
    const aside = drifted(cut.aside, k) * perch.side;
    look.set(
      pivot.x + Math.cos(facing) * aside,
      pivot.y + drifted(cut.look, k),
      pivot.z - Math.sin(facing) * aside,
    );
    const lens = Math.tan((drifted(cut.fov, k) * RAD) / 2);
    return {
      eye,
      look,
      fov: roomier((2 * Math.atan(lens * Math.max(1, WIDE / aspect) ** NARROW)) / RAD, aspect),
      roll: drifted(cut.roll, k) * perch.side,
    };
  }
}
