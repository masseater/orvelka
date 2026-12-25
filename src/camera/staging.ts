import { Vector3, type Mesh } from "three/webgpu";
import { clamp } from "#/math.ts";
import { mechOf } from "#/mech/index.ts";
import { clickOf, ease, mix, type Playing } from "#/motion/index.ts";
import {
  ST,
  bySlot,
  cloneWorld,
  groundAt,
  spec,
  stepWorld,
  surfaceAt,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import {
  LOOKS,
  SETS,
  hoist,
  obstaclesIn,
  type Arena,
  type Camp,
  type Obstacle,
  type Sight,
  type Spot,
  type StageSet,
} from "#/stage/index.ts";
import type { Take } from "./camera.ts";
import type { CameraCue } from "./cue-kit.ts";
import { GRAZE, corners, seatFor, veiled, type Moment } from "./duo.ts";
import { aim, fitted, shoot, widened, type Fit, type Lens, type Pane, type Path } from "./frame.ts";
import { Doll } from "./outline.ts";
import { crowded, free, openness, roomy, type Mass, type Scenery } from "./sight.ts";
import { Verdict, descent, type Outcome } from "./verdict.ts";
import { lain, ruinOf, sink, told, type Ruin } from "./wreck.ts";

export const OPENING = { full: 360, brief: 150, solo: 120 };
export type Opening = keyof typeof OPENING;
export const CLOSING = 300;

export type Phase = "open" | "play" | "blow" | "tableau";
export type Cast = "title" | "rival" | "own" | "duel" | "front";

export interface Cue {
  name: string;
  slot?: number;
  k: number;
}

interface Ahead {
  t: number;
  body: Mass;
  front: Mass | null;
  others: Mass[];
}

interface Seat {
  take: Take;
  near: number;
  held: readonly Vector3[] | null;
}

interface Bearing {
  yaw: number;
  lift: number;
}

interface Scene {
  cast: Cast;
  from: number;
  down: readonly [lead: number, mate: number];
}

export const SIGN = 90;
const PLANS: Record<Opening, readonly Scene[]> = {
  full: [
    { cast: "title", from: 0, down: [0, 0] },
    { cast: "rival", from: SIGN, down: [1, 8] },
    { cast: "own", from: 158, down: [1, 8] },
    { cast: "duel", from: 225, down: [0, 0] },
    { cast: "front", from: 293, down: [0, 0] },
  ],
  brief: [
    { cast: "duel", from: 0, down: [0, 0] },
    { cast: "front", from: 90, down: [0, 0] },
  ],
  solo: [{ cast: "own", from: 0, down: [1, 8] }],
};
const GLIDE: Record<Opening, number> = { full: 68, brief: 90, solo: 120 };
const HELD_AT = [30, 42, 48, 54];
const SWAYED_AT = [160, 320, 490];
const FRONT: CameraCue = {
  from: 0,
  to: 1,
  ease: 0,
  back: 42,
  dolly: 0.74,
  orbit: 150,
  rise: -8,
  fov: -8,
};
const KNEEL = 12;
const SHOWN = 18;
const LEAP = 50;
const REST = 44;
const DAZZLED = 12;
const CRASH = 96;
export const VERDICT = 150;
const SETTLED = 66;
const HOLD = 70;
const LOW = 0.32;
const TRAIL = { hit: 0.24, fall: 0.62 };
const DOLLY = { hit: 0.05, blast: -0.03 };
const APART = 14;
const GLIMPSE = 9;
const BLAST = { tall: 27, half: 15 };
const SHOVED = { back: 22, up: 3, over: 26 };
const LYING = 13;
const LIFTS = [0, 7, 16];
const TOLL = { hidden: 6, crowd: 5, cramped: 2, veil: 4, lift: 0.04 };

const smooth = (x: number): number => ease(clamp(x, 0, 1));
const between = (a: Mass, b: Mass, k: number): Mass => ({
  at: a.at.clone().lerp(b.at, k),
  tall: mix(a.tall, b.tall, k),
  half: mix(a.half, b.half, k),
});
const out = (x: number): number => 1 - (1 - clamp(x, 0, 1)) ** 3;
const heading = (yaw: number): [number, number] => [Math.sin(yaw), Math.cos(yaw)];
const chestOf = ({ x, y, z }: Fighter): Vector3 => new Vector3(x, y + 10, z);

const POSTS = {
  rival: { lead: [-9.5, 7], mate: [11, -11] },
  own: { lead: [0, 0], mate: [18, -11] },
  shared: { lead: [-10.5, 0], mate: [10.5, 0] },
  podium: { lead: [0, 0], mate: [15, -12] },
  duel: { lead: [13, 3], mate: [30, -11] },
} as const;
const SKID = { from: 2.7, over: 15 };
const FACING = 0.5;
const PAIR: Pane = { left: 0.05, right: 0.95, top: 0.07, bottom: 0.8 };
const ALONE: Pane = { left: 0.34, right: 0.97, top: 0.05, bottom: 0.93 };
const FOUR: Pane = { left: 0.04, right: 0.96, top: 0.08, bottom: 0.77 };
const BLOW: Pane = { left: 0.07, right: 0.93, top: 0.07, bottom: 0.8 };
const BOOM: Pane = { left: 0.05, right: 0.95, top: 0.05, bottom: 0.92 };
const LONG: Lens = { least: 12, most: 60 };
const FAR: Lens = { least: 20, most: 40 };
const CLOSEUP: Lens = { least: 46, most: 58 };
const ASIDE: Lens = { least: 24, most: 52 };
const PORTRAIT: Lens = { least: 20, most: 60 };
const AFTER = 50;

const EDGE = -21;
const SAFE = 0.93;
export const WING = 12.4;

export class Staging {
  private readonly real: World;
  private readonly slots: number[];
  phase: Phase = "play";
  t = 0;
  since = 0;
  cues: Cue[] = [];
  thuds: { x: number; y: number; z: number }[] = [];
  wipe = false;
  readonly span: number;
  private readonly opening: Opening;
  private readonly set: StageSet;
  private readonly cast: World;
  private readonly board: Mesh | null = null;
  private readonly letters: Verdict | null;
  private shown = new Map<number, Playing>();
  private steps = 0;
  private ruins: Ruin[] = [];
  private mixed: World | null = null;
  private angle: number[] = [];
  private bearings: Bearing[] = [];
  private readonly seats = new Map<string, Seat | null>();
  private known: Scenery | null = null;
  private readonly tracks = new Map<number, { was: Mass; now: Mass }>();
  private outcome: Outcome[] = [];
  private ready = false;
  private readonly dolls = new Map<number, Doll>();
  private readonly outlines = new Map<string, readonly Vector3[]>();
  private readonly fits = new Map<string, Fit>();

  readonly ends: boolean;
  private readonly fixed: boolean;
  drawsNear = true;
  piled: Obstacle = () => false;
  vacant: ((aspect: number) => Pane) | null = null;

  constructor(
    arena: Arena,
    real: World,
    slots: number[],
    { opening, ends, fixed }: { opening: Opening | null; ends: boolean; fixed?: boolean },
  ) {
    this.real = real;
    this.slots = slots;
    this.ends = ends;
    this.fixed = !!fixed;
    this.opening = opening ?? "brief";
    this.span = opening ? OPENING[opening] : 0;
    this.set = SETS[real.stage.id] ?? SETS["saltpan"]!;
    this.cast = cloneWorld(real);
    if (opening === "full" && SETS[real.stage.id]) this.board = hoist(arena, real.stage, this.set);
    this.letters = ends ? new Verdict(arena, real) : null;
    if (!opening) return;
    this.phase = "open";
    this.t = -1;
    for (const f of this.cast.fighters) f.state = ST.dead;
  }

  get world(): World {
    return this.phase === "open" || this.phase === "tableau"
      ? this.cast
      : this.phase === "blow"
        ? (this.mixed ?? this.real)
        : this.real;
  }

  get holds(): boolean {
    return this.phase === "open" || this.phase === "tableau";
  }

  get pace(): number {
    return this.phase === "blow" ? this.paceAt(this.t) : 1;
  }

  private paceAt(t: number): number {
    if (!this.ruins.length) return mix(0.6, 0.02, out(t / 16));
    return t >= REST ? 1 : t < 9 ? 0.06 : mix(0.16, 0.34, (t - 9) / (REST - 9));
  }

  get done(): boolean {
    return this.t >= CLOSING && (this.phase === "tableau" || this.phase === "blow");
  }

  get idle(): boolean {
    return !this.ruins.length;
  }

  get dim(): number {
    return this.phase === "blow" && !this.idle && this.t < REST ? smooth(this.t / DAZZLED) : 0;
  }

  get bared(): number | null {
    return this.phase === "blow" && this.t < CRASH ? (this.ruins[0]?.slot ?? null) : null;
  }

  get skippable(): boolean {
    if (this.phase === "play") return false;
    return this.phase === "open"
      ? !this.fixed && this.t < this.span - LEAP - 10
      : this.t >= HOLD && this.t < CLOSING;
  }

  private get plan(): readonly Scene[] {
    return PLANS[this.opening];
  }

  get scene(): Scene & { u: number } {
    const s = this.plan.findLast((q) => q.from <= Math.max(0, this.t))!;
    return { ...s, u: this.t - s.from };
  }

  get hud(): number {
    if (this.phase === "open") return smooth((this.t - this.span + 60) / 40);
    if (this.phase === "blow") return 1 - smooth(this.t / 14);
    return this.phase === "play" ? 1 : 0;
  }

  get wide(): boolean {
    return this.phase === "open" && this.scene.cast === "title";
  }

  get whole(): boolean {
    if (this.phase === "play") return false;
    const cast = this.phase === "open" ? this.scene.cast : null;
    if (cast === "front") return false;
    return (
      cast === "title" ||
      cast === "duel" ||
      this.phase === "blow" ||
      new Set(this.slots.map((_, i) => this.team(i))).size === 1
    );
  }

  get cue(): CameraCue | null | undefined {
    if (this.phase !== "open") return undefined;
    const s = this.scene;
    return s.cast === "front" && s.u < SHOWN ? FRONT : null;
  }

  get enters(): boolean {
    return this.phase === "open" && this.scene.cast === "front" && !this.ready;
  }

  result(i: number): Outcome {
    return this.outcome[i] ?? "draw";
  }

  show(slot: number): Playing | null {
    return this.shown.get(slot) ?? null;
  }

  settle(): void {
    this.ready = true;
  }

  sit(i: number, slot: number): void {
    this.slots[i] = slot;
  }

  beat(struck = false): void {
    if (struck && this.skippable) return this.skip();
    this.cues = [];
    this.thuds = [];
    this.wipe = false;
    this.cast.events = [];
    if (this.phase === "play") {
      this.since++;
      return;
    }
    this.t++;
    if (this.phase === "open") this.open();
    else if (this.phase === "blow") this.blow();
    else this.pose();
  }

  rehearse(look: () => void): void {
    const { phase, t } = this;
    if (phase === "open") for (const { cast } of this.plan) this.crew(cast, 0);
    const acts = phase === "open" ? this.plan.map(({ from }) => from + SHOWN * 2) : [];
    for (this.t of acts) look();
    this.phase = "play";
    for (let i = 0; i < 2; i++) look();
    Object.assign(this, { phase, t });
  }

  close(): void {
    if (this.phase !== "open") return;
    this.t = this.span;
    this.begin();
  }

  watch(w: World): void {
    if (this.phase === "blow") {
      this.steps++;
      this.wreck(w);
      return;
    }
    if (this.phase !== "play" || !this.ends || !w.over) return;
    this.phase = "blow";
    this.t = 0;
    this.steps = 0;
    this.cues = [{ name: "final", k: 1 }];
    this.outcome = this.slots.map((s) =>
      w.winner === 2 ? "draw" : bySlot(w, s)!.team === w.winner ? "win" : "lose",
    );
    this.ruins = w.events
      .filter((e) => e.t === "kill")
      .map((e) => ruinOf(w, e))
      .sort((a, b) => Math.sign(b.by) - Math.sign(a.by));
    for (const { slot } of w.fighters) this.outlines.delete(`podium${slot}`);
    this.angle = [];
    this.bearings = [];
    this.known = null;
    this.seats.clear();
    this.tracks.clear();
    this.wreck(w);
    this.trail();
  }

  focus(i: number): Vector3 | null {
    return this.take(i, 1, 16 / 9)?.look ?? null;
  }

  take(i: number, alpha: number, aspect: number): Take | null {
    const time = this.t - 1 + alpha;
    const fit = (fov: number, k: number): number =>
      Math.min(
        92,
        (Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(1, 1.7778 / aspect) ** k) * 360) /
          Math.PI,
      );
    if (this.phase === "open") {
      const s = this.scene;
      const u = Math.max(0, time - s.from);
      if (s.cast === "title") return this.sweep(u / SIGN, (f) => widened(f, aspect));
      if (s.cast === "rival") return this.rival(i, u, aspect);
      if (s.cast === "own") return this.own(i, u, aspect);
      return s.cast === "duel" ? this.duel(u, aspect) : null;
    }
    if (this.phase === "blow")
      return this.ruins.length
        ? (this.decisive(time, alpha, aspect) ?? this.last(i, time, alpha, aspect))
        : this.halt(i, time, (f) => fit(f, 0.5));
    return this.phase === "tableau" ? this.verdict(i, time - VERDICT, aspect) : null;
  }

  dispose(): void {
    this.board?.geometry.dispose();
    this.letters?.dispose();
  }

  private skip(): void {
    if (this.phase === "open") {
      this.t = this.span - LEAP - 1;
      this.beat();
      this.cues = [{ name: "ready", k: 1 }];
      return;
    }
    if (this.t >= VERDICT + SETTLED) {
      this.t = CLOSING - 1;
      return this.beat();
    }
    if (this.phase === "blow") this.gather();
    this.t = VERDICT + SETTLED - 1;
    this.beat();
    this.wipe = true;
    this.cues = [...new Set(this.outcome)].map((name) => ({ name, k: 1 }));
  }

  private ground(x: number, z: number): number {
    return groundAt(this.real.stage, x, z, 4);
  }

  private team(i: number): number {
    return bySlot(this.real, this.slots[i]!)!.team;
  }

  private wanted(team: number, cast: Cast): boolean {
    if (cast === "title") return false;
    if (cast === "duel" || cast === "front") return true;
    return this.slots.some((_, i) => (this.team(i) === team) === (cast === "own"));
  }

  lead(team: number): number {
    const own = this.slots.find((s) => bySlot(this.real, s)!.team === team);
    return own ?? this.real.fighters.find((f) => f.team === team)!.slot;
  }

  private shared(team: number): boolean {
    return this.slots.filter((s) => bySlot(this.real, s)!.team === team).length > 1;
  }

  private post(f: Fighter, cast: Cast | "podium"): Spot {
    const [first, both] = [f.slot === this.lead(f.team), this.shared(f.team)];
    const alone = this.real.fighters.filter((q) => q.team === f.team).length < 2;
    const camp = this.set.camps[f.team as 0 | 1];
    const c = cast === "duel" ? this.set.ring : cast === "podium" ? this.home(f.team) : camp;
    const kind = both && (cast === "own" || cast === "podium") ? "shared" : cast;
    const [x, z] =
      kind in POSTS && !(alone && kind !== "duel")
        ? POSTS[kind as keyof typeof POSTS][first ? "lead" : "mate"]
        : [0, 0];
    const left = cast === "duel" && f.team === this.team(0);
    const side = cast === "duel" ? (left ? -1 : 1) : cast === "podium" ? 1 : camp.side;
    const [s, k] = heading(c.yaw);
    return {
      x: c.x + k * x * side + s * z,
      z: c.z - s * x * side + k * z,
      yaw: cast === "duel" ? c.yaw - side * (Math.PI / 2 - FACING) : c.yaw,
    };
  }

  private stand(f: Fighter, { x, z, yaw }: Spot, lift: number, play: Playing | null): void {
    Object.assign(f, {
      x,
      z,
      y: this.ground(x, z) + lift,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw,
      target: -1,
      grounded: lift > 0 ? 0 : 1,
      state: ST.ground,
      stateFrame: this.t,
      stateLength: 0,
      action: null,
      meleeKey: "",
      hitstop: 0,
    });
    if (play) this.shown.set(f.slot, play);
  }

  private open(): void {
    if (this.t >= this.span) return this.begin();
    const s = this.scene;
    const u = s.u;
    this.cast.frame++;
    this.shown.clear();
    if (this.board) this.board.visible = s.cast === "title";
    if (this.t === 0 && s.cast === "title") this.cues.push({ name: "sweep", k: 1 });
    if (this.t === this.span - 60 && this.opening !== "solo")
      this.cues.push({ name: "ready", k: 1 });
    for (const f of this.cast.fighters) {
      const real = bySlot(this.real, f.slot)!;
      if (!this.wanted(f.team, s.cast)) f.state = ST.dead;
      else if (s.cast === "front") {
        this.stand(f, real, 0, u < SHOWN ? { name: "enter", t: 80 + u } : null);
        if (u >= SHOWN) f.target = real.target;
      } else if (s.cast === "duel") this.skid(f, u);
      else this.drop(f, this.post(f, s.cast), s.down[f.slot === this.lead(f.team) ? 0 : 1] - u);
    }
  }

  private skid(f: Fighter, u: number): void {
    const p = this.post(f, "duel");
    const left = Math.max(0, SKID.over - u);
    const v = (SKID.from * left) / SKID.over;
    const [dx, dz] = heading(p.yaw);
    const gap = (v * left) / 2;
    this.stand(f, { x: p.x - dx * gap, z: p.z - dz * gap, yaw: p.yaw }, 0, null);
    Object.assign(f, { target: this.lead(1 - f.team), stateFrame: Math.max(0, u - SKID.over) });
    if (left) Object.assign(f, { state: ST.slide, stateFrame: u, vx: dx * v, vz: dz * v });
    if (!u && f.slot === this.lead(f.team)) this.cues.push({ name: "drop", slot: f.slot, k: 0.6 });
  }

  private drop(f: Fighter, p: Spot, s: number): void {
    if (s > 44) {
      f.state = ST.dead;
      return;
    }
    this.stand(f, p, descent(s), s <= -KNEEL ? { name: "enter", t: -s - KNEEL } : null);
    if (s > 0) Object.assign(f, { state: ST.enter, stateFrame: 60 - s, vy: -1.5 - 0.06 * s });
    else if (s > -KNEEL) Object.assign(f, { state: ST.land, stateFrame: -s, stateLength: 38 });
    if (s === 0) {
      this.cast.events.push(told("land", f));
      this.cues.push({ name: "drop", slot: f.slot, k: 1 });
    }
    if (s === 16 - KNEEL - clickOf(spec(f).id))
      this.cues.push({ name: "pose", slot: f.slot, k: 1 });
  }

  private outline(f: Fighter, cast: Cast | "podium"): readonly Vector3[] {
    const key = `${cast}${f.slot}`;
    const had = this.outlines.get(key);
    if (had) return had;
    let doll = this.dolls.get(f.slot);
    if (!doll) this.dolls.set(f.slot, (doll = new Doll(f)));
    const at = { ...f };
    this.stand(at, this.post(f, cast), 0, null);
    const made = doll.outline(
      this.cast,
      at,
      cast === "duel"
        ? [null]
        : cast === "podium"
          ? SWAYED_AT.map((t) => this.ending(f.team, t))
          : HELD_AT.map((t) => ({ name: "enter", t })),
    );
    this.outlines.set(key, made);
    return made;
  }

  private ending(team: number, t: number): Playing {
    const { winner } = this.real;
    return winner === 2
      ? { name: "enter", t: t + 60 }
      : { name: team === winner ? "win" : "lose", t };
  }

  private crew(cast: Cast, team: number): readonly Vector3[] {
    if (cast === "title" || cast === "front") return [];
    return this.real.fighters
      .filter((f) => cast === "duel" || f.team === team)
      .flatMap((f) => this.outline(f, cast));
  }

  private begin(): void {
    this.phase = "play";
    this.since = 0;
    this.shown.clear();
    if (this.board) this.board.visible = false;
    this.cues.push({ name: "go", k: 1 });
  }

  private wreck(w: World): void {
    const events = w.events.filter((e) => e.t !== "kill" && !(this.steps && e.t === "over"));
    const fighters = w.fighters.map((f) => {
      const r = this.ruins.find((q) => q.slot === f.slot);
      if (!r) return f;
      const sunk = sink(w, f, r, this.steps, this.t >= CRASH);
      events.push(...sunk.events);
      if (sunk.play) this.shown.set(f.slot, sunk.play);
      else this.shown.delete(f.slot);
      return sunk.body;
    });
    this.mixed = { ...w, fighters, events };
  }

  private trail(): void {
    const keen = this.t < REST ? TRAIL.hit : TRAIL.fall;
    for (const f of this.world.fighters) {
      const r = this.ruins.find((q) => q.slot === f.slot);
      const spot = this.massAt(f, 7, r ? lain(r) : f.state === ST.down);
      const cut = this.t === REST || this.t === CRASH;
      const was = (!cut && this.tracks.get(f.slot)?.now) || spot;
      this.tracks.set(f.slot, { was, now: between(was, spot, keen) });
    }
  }

  private mass(slot: number, alpha: number, half = 7): Mass {
    const { was, now } = this.tracks.get(slot)!;
    return { ...between(was, now, alpha), half };
  }

  private ahead(until: number, but: readonly number[]): Ahead[] {
    const w = cloneWorld(this.real);
    const r = { ...this.ruins[0]! };
    const seen: Ahead[] = [];
    let flow = 0;
    for (let { t, steps } = this; t < until; t++) {
      if ((flow += this.paceAt(t)) >= 1) {
        flow--;
        stepWorld(w, []);
        sink(w, bySlot(w, r.slot)!, r, ++steps, t >= CRASH);
      }
      if ((until - t) % GLIMPSE !== 1) continue;
      const others = w.fighters.filter((f) => !but.includes(f.slot) && f.state !== ST.dead);
      const by = bySlot(w, r.by);
      seen.push({
        t,
        body: this.massAt(r, 8, lain(r)),
        front: by && by.state !== ST.dead ? this.massAt(by, 7) : null,
        others: others.map((f) => this.massAt(f, 5)),
      });
    }
    return seen;
  }

  private massAt({ slot, x, y, z }: Ruin | Fighter, half: number, lies = false): Mass {
    return { at: new Vector3(x, y, z), tall: lies ? LYING : this.tall(slot), half };
  }

  private blow(): void {
    this.trail();
    if (this.t === REST && this.ruins.length)
      for (const r of this.ruins) this.cues.push({ name: "fall", slot: r.slot, k: 1 });
    if (this.t >= VERDICT) {
      this.gather();
      this.pose();
    }
  }

  private gather(): void {
    this.phase = "tableau";
    this.wipe = true;
    this.cast.shots = [];
    this.cast.assists = [];
    this.cast.frame = this.real.frame;
    for (const f of this.cast.fighters) {
      const r = bySlot(this.real, f.slot)!;
      Object.assign(f, { hp: Math.max(r.hp, r.hpMax * 0.16), burstLeft: 0, mode: 0 });
    }
    this.slots.forEach((_, i) => {
      const team = this.team(i);
      this.letters!.lay(this.result(i), this.home(team), this.edge(team));
    });
  }

  private home(team: number): Camp {
    const w = this.real.winner;
    return this.set.camps[w === 2 ? (team as 0 | 1) : team === w ? 0 : 1];
  }

  private pose(): void {
    const u = this.t - VERDICT;
    this.cast.frame++;
    this.shown.clear();
    if (u === 0) {
      for (const name of new Set(this.outcome)) this.cues.push({ name, k: 1 });
      const teams = this.slots.map((_, i) => this.team(i));
      for (const f of this.cast.fighters) if (teams.includes(f.team)) this.outline(f, "podium");
    }
    for (const f of this.cast.fighters) {
      const late = f.slot === this.lead(f.team) ? 0 : 7;
      this.stand(f, this.post(f, "podium"), 0, this.ending(f.team, Math.max(0, u - late)));
    }
    this.thuds = this.letters!.fall(new Set(this.outcome), u);
  }

  private edge(team: number): number {
    return EDGE - (this.shared(team) ? 10.5 : 0);
  }

  private sweep(k: number, fit: (fov: number) => number): Take {
    const e = out(k);
    const { from, to } = this.set;
    const v = (a: Sight["eye"], b: Sight["eye"]): Vector3 =>
      new Vector3(mix(a[0], b[0], e), mix(a[1], b[1], e), mix(a[2], b[2], e));
    return {
      eye: v(from.eye, to.eye),
      look: v(from.look, to.look),
      fov: fit(mix(from.fov, to.fov, e)),
      roll: 0,
    };
  }

  private around(c: Spot, yaw: number, far: number, high: number): Vector3 {
    const [dx, dz] = heading(yaw);
    const eye = new Vector3(c.x + dx * far, 0, c.z + dz * far);
    eye.y = Math.max(
      this.ground(c.x, c.z) + high,
      surfaceAt(this.real.stage, eye.x, eye.z) + Math.min(high, 2.4),
    );
    return eye;
  }

  private film(
    cast: Cast,
    team: number,
    { path, pane, lens }: { path: Path; pane: Pane; lens: Lens },
    u: number,
    aspect: number,
  ): Take {
    const points = this.crew(cast, team);
    const key = `${cast} ${team} ${aspect}`;
    let fit = this.fits.get(key);
    if (!fit) {
      fit = fitted(path, points, pane, { ...lens, most: widened(lens.most, aspect) }, aspect);
      this.fits.set(key, fit);
    }
    return shoot(path, out(u / GLIDE[this.opening]), fit, points, pane, aspect);
  }

  private rival(i: number, u: number, aspect: number): Take {
    const team = 1 - this.team(i);
    const c = this.set.camps[team as 0 | 1];
    const path: Path = (k, away) =>
      this.around(c, c.yaw - c.side * mix(0.46, 0.2, k), mix(74, 66, k) * away, 3.4);
    return this.film("rival", team, { path, pane: PAIR, lens: FAR }, u, aspect);
  }

  private own(i: number, u: number, aspect: number): Take {
    const team = this.team(i);
    const c = this.set.camps[team as 0 | 1];
    const own = bySlot(this.real, this.slots[i]!)!;
    const mate = this.real.fighters.find((f) => f.team === team && f !== own);
    const p = this.post(own, "own");
    const q = mate ? this.post(mate, "own") : p;
    const [ox, oz] = heading(c.yaw);
    const across = mate ? Math.sign((q.x - p.x) * oz - (q.z - p.z) * ox) || 1 : c.side;
    const path: Path = (k, away) =>
      this.around(p, c.yaw + across * mix(0.3, 0.14, k), mix(29, 25, k) * away, 2.2);
    const pane = this.opening === "solo" ? ALONE : PAIR;
    return this.film("own", team, { path, pane, lens: CLOSEUP }, u, aspect);
  }

  private duel(u: number, aspect: number): Take {
    const c = this.set.ring;
    const path: Path = (k, away) =>
      this.around(c, c.yaw + mix(0.16, 0.03, k), mix(66, 60, k) * away, 2.6);
    return this.film("duel", 0, { path, pane: FOUR, lens: ASIDE }, u, aspect);
  }

  private get scenery(): Scenery {
    if (this.known) return this.known;
    const still = obstaclesIn(this.real);
    const solid: Obstacle = (x, y, z) => still(x, y, z) || this.piled(x, y, z);
    return (this.known = { stage: this.real.stage, solid, still });
  }

  private get lit(): number {
    const { sunDir } = LOOKS[this.real.stage.id]!.sky;
    return Math.atan2(sunDir[0], sunDir[2]);
  }

  private decisive(time: number, alpha: number, aspect: number): Take | null {
    const { slot, by } = this.ruins[0]!;
    const crash = time >= CRASH;
    if (by < 0 || (!crash && time >= REST)) return null;
    const key = `${crash} ${aspect.toFixed(1)}`;
    let seat = this.seats.get(key);
    if (seat === undefined) this.seats.set(key, (seat = this.paired(crash, aspect)));
    if (!seat) return null;
    const { take, near, held } = seat;
    const k = crash ? (time - CRASH) / (VERDICT - CRASH) : out(time / REST);
    const push = take.look.clone().sub(take.eye);
    push.setLength(Math.min(near, push.length()) * (crash ? DOLLY.blast : DOLLY.hit) * k);
    const eye = take.eye.clone().add(push);
    eye.y = Math.max(eye.y, surfaceAt(this.real.stage, eye.x, eye.z) + 2);
    const points = held ?? [by, slot].flatMap((s) => corners(this.mass(s, alpha)));
    const { look } = aim(eye, points, crash ? BOOM : BLOW, take.fov, aspect);
    return { eye, look, fov: take.fov, roll: crash ? 0 : 3 * (1 - k) };
  }

  private paired(crash: boolean, aspect: number): Seat | null {
    const { slot, by } = this.ruins[0]!;
    const seen = this.ahead(crash ? VERDICT : REST, [slot, by]);
    const moments = seen.flatMap(({ body, front, others }): Moment[] =>
      front ? [{ front, back: { ...body, ...(crash ? BLAST : { half: 7 }) }, others }] : [],
    );
    if (moments.length < seen.length) return null;
    const take = seatFor({
      scenery: this.scenery,
      moments,
      pane: crash ? BOOM : BLOW,
      lens: { ...LONG, most: widened(LONG.most, aspect) },
      lit: this.lit,
      aspect,
      backlit: crash,
    });
    const { front, back } = moments.at(-1)!;
    return (
      take && {
        take,
        near: front.at.distanceTo(take.eye),
        held: crash ? [...corners(front), ...corners(back)] : null,
      }
    );
  }

  private last(i: number, time: number, alpha: number, aspect: number): Take {
    const r = this.ruins[0]!;
    const from = (this.bearings[i] ??= this.seat(r, i, aspect));
    return this.over(this.mass(r.slot, alpha, 8), from, time, aspect);
  }

  private over(body: Mass, { yaw, lift }: Bearing, time: number, aspect: number): Take {
    const low = time >= REST;
    const k = low ? out((time - REST) / 70) : time / REST;
    const blown = out((time - CRASH) / SHOVED.over);
    const [dx, dz] = heading(yaw + (low ? LOW : 0) + 0.12 * k);
    const far = (low ? 30 - 3 * k : 38 - 6 * k) + SHOVED.back * blown;
    const eye = new Vector3(body.at.x + dx * far, 0, body.at.z + dz * far);
    eye.y = Math.max(
      surfaceAt(this.real.stage, eye.x, eye.z) + 2,
      body.at.y + (low ? 2.4 : 6 - 2 * k) + SHOVED.up * blown + lift,
    );
    const fov = widened(low ? 48 : 44, aspect, 0.5);
    const { tall, half } = body;
    const seen = {
      ...body,
      tall: mix(tall, BLAST.tall, blown),
      half: mix(half, BLAST.half, blown),
    };
    return {
      eye,
      look: aim(eye, corners(seen), BLOW, fov, aspect).look,
      fov,
      roll: low ? 0 : 3.5 * (1 - k),
    };
  }

  private halt(i: number, time: number, fit: (fov: number) => number): Take {
    const w = this.real;
    const own = bySlot(w, this.slots[i]!)!;
    const f =
      [own, ...w.fighters.filter((q) => q.team === own.team), ...w.fighters].find(
        (q) => q.state !== ST.dead,
      ) ?? own;
    const foe = bySlot(w, f.target) ?? w.fighters.find((q) => q.team !== f.team)!;
    const back = Math.atan2(f.x - foe.x, f.z - foe.z);
    const turn = (this.angle[i] ??= this.round(f, back));
    const k = smooth(time / VERDICT);
    const yaw = back + turn * k;
    const far = mix(46, 30, k);
    const [dx, dz] = heading(yaw);
    const eye = new Vector3(f.x + dx * far, 0, f.z + dz * far);
    const open = free(this.scenery, chestOf(f), eye.clone().setY(f.y + 8));
    if (open < 1) eye.set(f.x + dx * far * open * 0.9, 0, f.z + dz * far * open * 0.9);
    eye.y = Math.max(surfaceAt(w.stage, eye.x, eye.z) + 2, f.y + mix(15, 4, k));
    return {
      eye,
      look: new Vector3(f.x, f.y + mix(11, 9.6, k), f.z),
      fov: fit(mix(56, 44, k)),
      roll: 0,
    };
  }

  private round(f: Fighter, back: number): number {
    const open = (side: number): number =>
      [0.6, 1.2, 1.8, 2.4].reduce((sum, a) => {
        const [dx, dz] = heading(back + a * side);
        const to = new Vector3(f.x + dx * 38, f.y + 8, f.z + dz * 38);
        return sum + free(this.scenery, chestOf(f), to);
      }, 0);
    return open(1) >= open(-1) ? 2.5 : -2.5;
  }

  private seat(r: Ruin, i: number, aspect: number): Bearing {
    const { lit, scenery } = this;
    const { half } = this.real.stage;
    const own = bySlot(this.real, this.slots[i]!)!;
    const back = Math.atan2(own.x - r.x, own.z - r.z);
    const seen = this.ahead(VERDICT, [r.slot]);
    const flaw = (way: Bearing, { t, body, others }: Ahead): number => {
      const take = this.over(body, way, t, aspect);
      const { eye } = take;
      return (
        (1 - openness(scenery, eye, body)) * TOLL.hidden +
        crowded(scenery, take, body, aspect) * TOLL.crowd +
        (Math.max(Math.abs(eye.x), Math.abs(eye.z)) < half ? 0 : TOLL.cramped) +
        (roomy(scenery, eye) ? 0 : TOLL.cramped) +
        (others.some((o) => o.at.distanceTo(eye) < APART) ? TOLL.cramped : 0) +
        Math.max(0, veiled(take, body, others, aspect) - GRAZE) * TOLL.veil
      );
    };
    const charm = (yaw: number): number => {
      const [dx, dz] = heading(yaw);
      return (
        Math.cos(yaw - lit) * 0.7 +
        (1 - Math.abs(dx * r.dx + dz * r.dz)) * 0.9 +
        (own.slot === r.slot ? 0 : Math.cos(yaw - back) * 0.5)
      );
    };
    const ways = Array.from({ length: 24 }, (_, n) => (n / 24) * Math.PI * 2)
      .flatMap((yaw) => LIFTS.map((lift) => ({ yaw, lift, charm: charm(yaw) - lift * TOLL.lift })))
      .sort((a, b) => b.charm - a.charm);
    let best = { yaw: 0, lift: 0, worth: -Infinity };
    for (const way of ways) {
      if (way.charm <= best.worth) break;
      const flaws = seen.reduce((sum, a) => sum + flaw(way, a), 0) / seen.length;
      const worth = way.charm - flaws;
      if (worth > best.worth) best = { ...way, worth };
    }
    return best;
  }

  private verdict(i: number, u: number, aspect: number): Take {
    const stood = this.podium(i, u, aspect);
    const k = smooth((u - (CLOSING - VERDICT)) / AFTER);
    if (!this.vacant || !k) return stood;
    const shown = this.beside(this.team(i), u, this.vacant(aspect), aspect);
    const near = shown.look.clone().sub(shown.eye).length();
    const eye = stood.eye.clone().lerp(shown.eye, k);
    const ahead = stood.look.clone().sub(stood.eye).setLength(near);
    ahead.lerp(shown.look.clone().sub(shown.eye), k);
    return { eye, look: ahead.add(eye), fov: mix(stood.fov, shown.fov, k), roll: 0 };
  }

  private beside(team: number, u: number, pane: Pane, aspect: number): Take {
    const c = this.home(team);
    const [first] = this.cast.fighters.filter((f) => f.slot === this.lead(team));
    const wide = ((pane.right - pane.left) * aspect) / (pane.bottom - pane.top);
    const yaw = c.yaw + mix(-0.72, 0.12, clamp(wide - 0.6, 0, 1)) + Math.sin(u * 0.0052) * 0.08;
    const path: Path = (_, away) => this.around({ ...c, ...first }, yaw, 26 * away, 3.2);
    const bodies = this.cast.fighters
      .filter((f) => f.team === team)
      .flatMap((f) => this.outline(f, "podium"));
    const lens = { ...PORTRAIT, most: widened(PORTRAIT.most, aspect) };
    return shoot(path, 1, fitted(path, bodies, pane, lens, aspect), bodies, pane, aspect);
  }

  private tall(slot: number): number {
    return mechOf(spec(bySlot(this.real, slot)!).id).height + 1;
  }

  private podium(i: number, u: number, aspect: number): Take {
    const team = this.team(i);
    const c = this.home(team);
    const both = this.shared(team);
    const own = bySlot(this.cast, this.slots[i]!)!;
    const crew = this.cast.fighters.filter((f) => f.team === team);
    const p = both ? c : this.post(own, "podium");
    const k = smooth(u / 62);
    const later = this.drawsNear && !this.vacant ? smooth((u - (CLOSING - VERDICT)) / AFTER) : 0;
    const yaw = c.yaw + mix(0.62, 0.17, k) + Math.sin(Math.max(0, u - 60) * 0.0052) * 0.13;
    const far = mix(22, 38, k) + (both ? 9 : 0);
    const [dx, dz] = heading(yaw);
    const floor = this.ground(p.x, p.z);
    const eye = new Vector3(p.x + dx * far, 0, p.z + dz * far);
    eye.y = Math.max(surfaceAt(this.real.stage, eye.x, eye.z) + 1.8, floor + mix(3.4, 4.6, k));
    const bearing = (x: number, z: number, pad: number): number =>
      Math.atan2((x - eye.x) * dz - (z - eye.z) * dx + pad, (eye.x - x) * dx + (eye.z - z) * dz);
    const { x, z } = this.letters!.start(this.result(i), c, this.edge(team));
    const word = bearing(x, z, 0);
    const left = mix(
      Math.min(word, ...crew.map((f) => bearing(f.x, f.z, -WING))),
      bearing(own.x, own.z, -18),
      later,
    );
    const right = mix(
      Math.max(...crew.map((f) => bearing(f.x, f.z, WING))),
      bearing(own.x, own.z, WING),
      both ? later : 0,
    );
    const half = mix(
      Math.max(0.36 * aspect, 0.42),
      Math.max(0.39 * aspect, Math.tan((right - left) / 2) / SAFE),
      k,
    );
    const room = Math.atan(SAFE * half);
    const want =
      Math.atan(half * mix(-0.25, mix(crew.length > 1 ? -0.12 : -0.36, -0.12, later), k)) +
      bearing(own.x, own.z, 0) * later;
    const pan = mix(want, clamp(want, right - room, Math.max(right - room, left + room)), k);
    const tall = half / aspect;
    const low = mix(
      0.35,
      (floor - eye.y) / far + mix(0.92, 0.55, clamp((tall - 0.39) / 0.4, 0, 1)) * tall,
      k,
    );
    const side = Math.tan(pan) * far;
    return {
      eye,
      look: new Vector3(p.x + dz * side, eye.y + low * far, p.z - dx * side),
      fov: (Math.atan(tall) * 360) / Math.PI,
      roll: 0,
    };
  }
}
