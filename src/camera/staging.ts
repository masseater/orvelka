import { Vector3, type Mesh } from "three/webgpu";
import { clamp } from "#/math.ts";
import { MAT, type Palette } from "#/mech/index.ts";
import { clickOf, ease, mix, type Playing } from "#/motion/index.ts";
import {
  ST,
  bySlot,
  cloneWorld,
  groundAt,
  segmentHit,
  spec,
  surfaceAt,
  type Fighter,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import {
  LOOKS,
  SETS,
  letters,
  sign,
  type Arena,
  type Camp,
  type Letter,
  type Sight,
  type StageSet,
} from "#/stage/index.ts";
import type { Take } from "./camera.ts";
import type { CameraCue } from "./cue-kit.ts";

export const OPENING = { full: 360, brief: 150 };
export const CLOSING = 300;

export type Phase = "open" | "play" | "blow" | "tableau";
export type Cast = "title" | "rival" | "own" | "front";
export type Outcome = "win" | "lose" | "draw";

export interface Cue {
  name: string;
  slot?: number;
  k: number;
}

interface Scene {
  cast: Cast;
  from: number;
  down: readonly [lead: number, mate: number];
}

const FULL: readonly Scene[] = [
  { cast: "title", from: 0, down: [0, 0] },
  { cast: "rival", from: 112, down: [22, 34] },
  { cast: "own", from: 200, down: [32, 22] },
  { cast: "front", from: 300, down: [0, 0] },
];
const BRIEF: readonly Scene[] = [
  { cast: "own", from: 0, down: [20, 12] },
  { cast: "front", from: 95, down: [0, 0] },
];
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
const REST = 60;
const CRASH = 129;
export const VERDICT = 170;
const SETTLED = 66;
const HOLD = 90;
const FALL = 18;

const descent = (s: number): number => (s > 0 ? 1.5 * s + 0.03 * s * s : 0);
const smooth = (x: number): number => ease(clamp(x, 0, 1));
const out = (x: number): number => 1 - (1 - clamp(x, 0, 1)) ** 3;
const heading = (yaw: number): [number, number] => [Math.sin(yaw), Math.cos(yaw)];

interface Post {
  x: number;
  z: number;
}

interface Ruin {
  slot: number;
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  vy: number;
  yaw: number;
  flying: boolean;
  gone: boolean;
}

interface Word {
  meshes: { mesh: Mesh; item: Letter }[];
  width: number;
  tall: number;
}

const WORD = { right: -21, back: 36 };
const SAFE = 0.94;
export const WING = 12.4;
const WORDS: Record<Outcome, { text: string; tall: number; face: number }> = {
  win: { text: "カチ", tall: 27, face: 0xe79a08 },
  lose: { text: "マケ", tall: 27, face: 0xa8264a },
  draw: { text: "ヒキワケ", tall: 15, face: 0xe9dfca },
};

export class Staging {
  private readonly arena: Arena;
  private readonly real: World;
  private readonly slots: number[];
  phase: Phase = "play";
  t = 0;
  since = 0;
  cues: Cue[] = [];
  thuds: { x: number; y: number; z: number }[] = [];
  wipe = false;
  readonly span: number;
  private readonly plan: readonly Scene[];
  private readonly set: StageSet;
  private readonly cast: World;
  private readonly board: Mesh | null = null;
  private readonly words = {} as Record<Outcome, Word>;
  private shown = new Map<number, Playing>();
  private steps = 0;
  private ruins: Ruin[] = [];
  private mixed: World | null = null;
  private angle: { yaw: number; from: Vector3 }[] = [];
  private outcome: Outcome[] = [];
  private ready = false;

  readonly ends: boolean;
  private readonly fixed: boolean;
  drawsNear = true;

  constructor(
    arena: Arena,
    real: World,
    slots: number[],
    { opening, ends, fixed }: { opening: "full" | "brief" | null; ends: boolean; fixed?: boolean },
  ) {
    this.arena = arena;
    this.real = real;
    this.slots = slots;
    this.ends = ends;
    this.fixed = !!fixed;
    this.plan = opening === "full" ? FULL : BRIEF;
    this.span = opening ? OPENING[opening] : 0;
    this.set = SETS[real.stage.id] ?? SETS["saltpan"]!;
    this.cast = cloneWorld(real);
    if (opening === "full" && SETS[real.stage.id]) this.board = this.hoist();
    if (ends) for (const k of ["win", "lose", "draw"] as const) this.words[k] = this.cut(k);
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
    if (this.phase !== "blow") return 1;
    if (!this.ruins.length) return mix(0.6, 0.02, out(this.t / 16));
    return this.t >= REST ? 1 : this.t < 8 ? 0.06 : mix(0.2, 0.36, (this.t - 8) / (REST - 8));
  }

  get done(): boolean {
    return this.t >= CLOSING && (this.phase === "tableau" || this.phase === "blow");
  }

  get idle(): boolean {
    return !this.ruins.length;
  }

  get skippable(): boolean {
    if (this.phase === "play") return false;
    return this.phase === "open"
      ? !this.fixed && this.t < this.span - LEAP - 10
      : this.t >= HOLD && this.t < CLOSING;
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
    this.ruins = w.events.filter((e) => e.t === "kill").map((e) => this.fell(w, e));
    this.angle = [];
    this.wreck(w);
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
      if (s.cast === "title") return this.sweep(u / 112, (f) => fit(f, 1));
      if (s.cast === "front") return null;
      return s.cast === "rival"
        ? this.rival(i, u, s, (f) => fit(f, 0.7))
        : this.hero(i, u, s, (f) => fit(f, 0.6));
    }
    if (this.phase === "blow")
      return this.ruins.length
        ? this.last(i, time, (f) => fit(f, 0.5))
        : this.halt(i, time, (f) => fit(f, 0.5));
    return this.phase === "tableau" ? this.podium(i, time - VERDICT, aspect) : null;
  }

  dispose(): void {
    this.board?.geometry.dispose();
    for (const w of Object.values(this.words)) for (const m of w.meshes) m.item.geometry.dispose();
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

  private hoist(): Mesh {
    const { word, plate, mount, at, yaw } = this.set;
    const [sx, cx] = [Math.sin(yaw), Math.cos(yaw)];
    const reach = (x: number): number =>
      mount === "hang"
        ? 59 - at[1]
        : surfaceAt(this.real.stage, at[0] + x * cx, at[2] - x * sx) - at[1];
    const mesh = this.arena.stand(
      sign(word, LOOKS[this.real.stage.id]!.palette, plate, mount, reach),
    );
    mesh.position.set(...at);
    mesh.rotation.y = yaw;
    return mesh;
  }

  private cut(kind: Outcome): Word {
    const { text, tall, face } = WORDS[kind];
    const palette: Palette = {
      ...LOOKS[this.real.stage.id]!.palette,
      [MAT.trim]: { color: face, rough: 0.62, metal: 0.05 },
      [MAT.frame]: { color: 0x2f2226, rough: 0.7, metal: 0.3 },
    };
    const { list, width } = letters(text, palette, {
      tall,
      deep: tall * 0.2,
      face: MAT.trim,
      side: MAT.frame,
      back: MAT.frame,
    });
    return {
      width,
      tall,
      meshes: list.map((item) => {
        const mesh = this.arena.stand(item.geometry);
        mesh.visible = false;
        return { mesh, item };
      }),
    };
  }

  private team(i: number): number {
    return bySlot(this.real, this.slots[i]!)!.team;
  }

  private wanted(team: number, cast: Cast): boolean {
    return this.slots.some((_, i) => (this.team(i) === team) === (cast === "own"));
  }

  lead(team: number): number {
    const own = this.slots.find((s) => bySlot(this.real, s)!.team === team);
    return own ?? this.real.fighters.find((f) => f.team === team)!.slot;
  }

  private shared(team: number): boolean {
    return this.slots.filter((s) => bySlot(this.real, s)!.team === team).length > 1;
  }

  private post(c: Camp, f: Fighter, cast: Cast | "podium"): Post {
    const team = this.real.fighters.filter((q) => q.team === f.team);
    const first = f.slot === this.lead(f.team);
    const [s, k] = heading(c.yaw);
    const side = cast === "podium" ? 1 : c.side;
    const at = (x: number, z: number): Post => ({
      x: c.x + k * x * side + s * z,
      z: c.z - s * x * side + k * z,
    });
    if (team.length < 2) return at(0, 0);
    if (cast === "rival") return first ? at(-10.5, 1) : at(10.5, -5);
    if (this.shared(f.team)) return first ? at(-10.5, 0) : at(10.5, 0);
    return first ? at(0, 0) : cast === "podium" ? at(15, -12) : at(18, -11);
  }

  private stand(f: Fighter, p: Post, yaw: number, lift: number, play: Playing | null): void {
    Object.assign(f, {
      x: p.x,
      z: p.z,
      y: this.ground(p.x, p.z) + lift,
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
    if (this.t === this.span - 60) this.cues.push({ name: "ready", k: 1 });
    for (const f of this.cast.fighters) {
      const real = bySlot(this.real, f.slot)!;
      if (s.cast === "title" || (s.cast !== "front" && !this.wanted(f.team, s.cast)))
        f.state = ST.dead;
      else if (s.cast === "front") {
        this.stand(f, real, real.yaw, 0, u < SHOWN ? { name: "enter", t: 80 + u } : null);
        if (u >= SHOWN) f.target = real.target;
      } else
        this.drop(
          f,
          this.post(this.set.camps[f.team as 0 | 1], f, s.cast),
          this.set.camps[f.team as 0 | 1].yaw,
          s.down[f.slot === this.lead(f.team) ? 0 : 1] - u,
        );
    }
  }

  private drop(f: Fighter, p: Post, yaw: number, s: number): void {
    if (s > 44) {
      f.state = ST.dead;
      return;
    }
    this.stand(f, p, yaw, descent(s), s <= -KNEEL ? { name: "enter", t: -s - KNEEL } : null);
    if (s > 0) Object.assign(f, { state: ST.enter, stateFrame: 60 - s, vy: -1.5 - 0.06 * s });
    else if (s > -KNEEL) Object.assign(f, { state: ST.land, stateFrame: -s, stateLength: 38 });
    if (s === 0) {
      this.cast.events.push(this.event("land", f, 0));
      this.cues.push({ name: "drop", slot: f.slot, k: 1 });
    }
    if (s === 16 - KNEEL - clickOf(spec(f).id))
      this.cues.push({ name: "pose", slot: f.slot, k: 1 });
  }

  private event(
    t: SimEvent["t"],
    f: { slot: number; x: number; y: number; z: number },
    v: number,
  ): SimEvent {
    return { t, a: f.slot, b: -1, x: f.x, y: f.y, z: f.z, v, s: "" };
  }

  private begin(): void {
    this.phase = "play";
    this.since = 0;
    this.shown.clear();
    if (this.board) this.board.visible = false;
    this.cues.push({ name: "go", k: 1 });
  }

  private fell(w: World, e: SimEvent): Ruin {
    const f = bySlot(w, e.a)!;
    const hit = w.events.findLast((q) => q.t === "hit" && q.a === e.a);
    const by = bySlot(w, hit?.b ?? e.b);
    const [dx, dz] =
      by && by !== f ? [f.x - by.x, f.z - by.z] : [-Math.sin(f.yaw), -Math.cos(f.yaw)];
    const l = Math.hypot(dx, dz) || 1;
    const flying = f.y - groundAt(w.stage, f.x, f.z, f.y + 2) > 3;
    return {
      slot: f.slot,
      x: f.x,
      y: f.y,
      z: f.z,
      dx: dx / l,
      dz: dz / l,
      vy: flying ? 0.5 : 0,
      yaw: f.yaw,
      flying,
      gone: false,
    };
  }

  private wreck(w: World): void {
    const n = this.steps;
    const events = w.events.filter((e) => e.t !== "kill" && !(n && e.t === "over"));
    const fighters = w.fighters.map((f) => {
      const r = this.ruins.find((q) => q.slot === f.slot);
      return r ? this.sink(w, f, r, n, events) : f;
    });
    this.mixed = { ...w, fighters, events };
  }

  private sink(w: World, f: Fighter, r: Ruin, n: number, events: SimEvent[]): Fighter {
    const over = this.t >= CRASH;
    if (over && !r.gone) {
      r.gone = true;
      events.push(
        this.event("kill", { slot: r.slot, x: r.x, y: r.y + (r.flying ? 5 : 7), z: r.z }, 0),
      );
    }
    const push = (r.flying ? 0.8 : 1.1 * 0.88 ** n) * (n ? 1 : 0);
    const free =
      segmentHit(w.stage, r.x, r.y + 8, r.z, r.x + r.dx * 6, r.y + 8, r.z + r.dz * 6) < 0;
    const [vx, vz] = free && !r.gone ? [r.dx * push, r.dz * push] : [0, 0];
    r.x += vx;
    r.z += vz;
    const floor = groundAt(w.stage, r.x, r.z, r.y + 3);
    let landed = !r.flying;
    if (r.flying) {
      r.vy -= n ? 0.048 : 0;
      r.y = Math.max(floor, r.y + (n ? r.vy : 0));
      landed = r.y <= floor;
      if (landed) {
        r.flying = false;
        r.vy = -1;
        events.push(this.event("down", { slot: r.slot, x: r.x, y: r.y, z: r.z }, 0));
      }
    } else r.y = floor;
    const lying = r.vy < 0 && landed;
    this.shown.delete(r.slot);
    if (!lying && !r.flying && n >= FALL) this.shown.set(r.slot, { name: "fall", t: n - FALL });
    const st = r.gone
      ? ST.dead
      : r.flying
        ? ST.knock
        : lying
          ? ST.down
          : n < FALL
            ? ST.stagger
            : ST.ground;
    return {
      ...f,
      x: r.x,
      y: r.y,
      z: r.z,
      vx,
      vz,
      vy: r.flying ? r.vy : 0,
      yaw: r.yaw,
      state: st,
      stateFrame: n,
      stateLength: lying ? 200 : 46,
      grounded: r.flying ? 0 : 1,
      target: -1,
      hp: 1,
      action: null,
      meleeKey: "",
      hitstop: 0,
      burstLeft: 0,
    };
  }

  private blow(): void {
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
    this.slots.forEach((_, i) => this.lay(i));
  }

  private home(team: number): Camp {
    const w = this.real.winner;
    return this.set.camps[w === 2 ? (team as 0 | 1) : team === w ? 0 : 1];
  }

  private pose(): void {
    const u = this.t - VERDICT;
    this.cast.frame++;
    this.shown.clear();
    if (u === 0) for (const name of new Set(this.outcome)) this.cues.push({ name, k: 1 });
    for (const f of this.cast.fighters) {
      const c = this.home(f.team);
      const { winner } = this.real;
      const name = winner === 2 ? "enter" : f.team === winner ? "win" : "lose";
      const first = f.slot === this.lead(f.team);
      this.stand(f, this.post(c, f, "podium"), c.yaw, 0, {
        name,
        t: Math.max(0, u - (first ? 0 : 7)) + (name === "enter" ? 60 : 0),
      });
    }
    this.fall(u);
  }

  private edge(team: number): number {
    return WORD.right - (this.shared(team) ? 10.5 : 0);
  }

  private lay(i: number): void {
    const word = this.words[this.result(i)];
    const c = this.home(this.team(i));
    const [s, k] = heading(c.yaw);
    const edge = this.edge(this.team(i));
    word.meshes.forEach(({ mesh, item }) => {
      const x = item.x - word.width + edge;
      const z = -WORD.back;
      const px = c.x + (k * x + s * z);
      const pz = c.z + (-s * x + k * z);
      mesh.position.set(px, 0, pz);
      mesh.rotation.y = c.yaw;
      mesh.userData["floor"] =
        surfaceAt(
          this.real.stage,
          c.x + s * z + k * (x + item.width / 2),
          c.z + k * z - s * (x + item.width / 2),
        ) - 0.4;
      mesh.userData["mid"] = [px + (k * item.width) / 2, pz - (s * item.width) / 2];
    });
  }

  private fall(u: number): void {
    for (const kind of new Set(this.outcome)) {
      this.words[kind].meshes.forEach(({ mesh }, n) => {
        const s = 34 + n * 9 - u;
        mesh.visible = s < 26;
        const floor = mesh.userData["floor"] as number;
        mesh.position.y =
          floor +
          descent(s) * 1.6 +
          (s <= 0 && s > -9 ? Math.abs(Math.sin((-s / 9) * Math.PI)) * 0.9 * (1 + s / 9) : 0);
        mesh.rotation.z = s > 0 ? 0 : s > -9 ? Math.sin(s * 0.9) * 0.012 * (1 + s / 9) : 0;
        if (s !== 0) return;
        const [x, z] = mesh.userData["mid"] as [number, number];
        this.thuds.push({ x, y: floor, z });
      });
    }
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

  private rival(i: number, u: number, s: Scene, fit: (fov: number) => number): Take {
    const c = this.set.camps[(1 - this.team(i)) as 0 | 1];
    const a = c.yaw - c.side * 0.26;
    const far = 68 - 7 * out(u / 88);
    const [dx, dz] = heading(a);
    const floor = this.ground(c.x, c.z);
    const eye = new Vector3(c.x + dx * far, 0, c.z + dz * far);
    eye.y = Math.max(floor + 5, surfaceAt(this.real.stage, eye.x, eye.z) + 3.5);
    const high = descent(Math.max(0, s.down[0] - u));
    return { eye, look: new Vector3(c.x, floor + 8.6 + high * 0.92, c.z), fov: fit(26), roll: 0 };
  }

  private hero(i: number, u: number, s: Scene, fit: (fov: number) => number): Take {
    const team = this.team(i);
    const c = this.set.camps[team as 0 | 1];
    const own = bySlot(this.real, this.slots[i]!)!;
    const mate = this.real.fighters.find((f) => f.team === team && f !== own);
    const p = this.post(c, own, "own");
    const q = mate ? this.post(c, mate, "own") : p;
    const [ox, oz] = heading(c.yaw);
    const across = mate ? Math.sign((q.x - p.x) * oz - (q.z - p.z) * ox) || 1 : c.side;
    const a = c.yaw + across * (0.26 - 0.1 * out(u / 100));
    const far = 27 - 3 * out(u / 100);
    const [dx, dz] = heading(a);
    const eye = new Vector3(p.x + dx * far, 0, p.z + dz * far);
    const floor = this.ground(p.x, p.z);
    eye.y = Math.max(floor + 2.2, surfaceAt(this.real.stage, eye.x, eye.z) + 2);
    const k = mate ? 0.4 : 0;
    const high = Math.min(34, descent(Math.max(0, s.down[0] - u)) * 0.8);
    return {
      eye,
      look: new Vector3(mix(p.x, q.x, k), floor + 10.2 + high, mix(p.z, q.z, k)),
      fov: fit(54),
      roll: 0,
    };
  }

  private last(i: number, time: number, fit: (fov: number) => number): Take {
    const r = this.ruins[0]!;
    const seat = (this.angle[i] ??= this.seat(r, i));
    const low = time >= REST;
    const k = low ? out((time - REST) / 70) : time / REST;
    const far = low ? 25 - 3 * k : 36 - 7 * k;
    const yaw = seat.yaw + (low ? 0.32 : 0) + 0.12 * k;
    const [dx, dz] = heading(yaw);
    const eye = new Vector3(r.x + dx * far, 0, r.z + dz * far);
    const floor = surfaceAt(this.real.stage, eye.x, eye.z);
    eye.y = Math.max(floor + 2, low ? r.y + 2.4 : r.y + 6 - 2 * k);
    return {
      eye,
      look: new Vector3(r.x, r.y + (low ? 8.4 - 1.6 * k : 9.4), r.z),
      fov: fit(low ? 46 : 44 - 4 * k),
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
    const way = (this.angle[i] ??= this.round(f, back));
    const k = smooth(time / VERDICT);
    const yaw = back + way.yaw * k;
    const far = mix(46, 30, k);
    const [dx, dz] = heading(yaw);
    const eye = new Vector3(f.x + dx * far, 0, f.z + dz * far);
    const free = segmentHit(w.stage, f.x, f.y + 10, f.z, eye.x, f.y + 8, eye.z);
    if (free >= 0) eye.set(f.x + dx * far * free * 0.9, 0, f.z + dz * far * free * 0.9);
    eye.y = Math.max(surfaceAt(w.stage, eye.x, eye.z) + 2, f.y + mix(15, 4, k));
    return {
      eye,
      look: new Vector3(f.x, f.y + mix(11, 9.6, k), f.z),
      fov: fit(mix(56, 44, k)),
      roll: 0,
    };
  }

  private round(f: Fighter, back: number): { yaw: number; from: Vector3 } {
    const open = (side: number): number =>
      [0.6, 1.2, 1.8, 2.4].reduce((sum, a) => {
        const [dx, dz] = heading(back + a * side);
        const hit = segmentHit(
          this.real.stage,
          f.x,
          f.y + 10,
          f.z,
          f.x + dx * 38,
          f.y + 8,
          f.z + dz * 38,
        );
        return sum + (hit < 0 ? 1 : hit);
      }, 0);
    return { yaw: open(1) >= open(-1) ? 2.5 : -2.5, from: new Vector3(f.x, f.y, f.z) };
  }

  private seat(r: Ruin, i: number): { yaw: number; from: Vector3 } {
    const { stage } = this.real;
    const sun = LOOKS[stage.id]!.sky.sunDir;
    const lit = Math.atan2(sun[0], sun[2]);
    const own = bySlot(this.real, this.slots[i]!)!;
    const back = Math.atan2(own.x - r.x, own.z - r.z);
    let best = { yaw: lit, score: -99 };
    for (let n = 0; n < 16; n++) {
      const yaw = (n / 16) * Math.PI * 2;
      const [dx, dz] = heading(yaw);
      const [ex, ez] = [r.x + dx * 38, r.z + dz * 38];
      const y = Math.max(surfaceAt(stage, ex, ez) + 2, r.y + 5);
      const hit = segmentHit(stage, r.x, r.y + 9, r.z, ex, y, ez);
      const open = hit < 0 ? 1 : hit;
      const inside = Math.max(Math.abs(ex), Math.abs(ez)) < stage.half ? 0 : 1;
      const wide = 1 - Math.abs(dx * r.dx + dz * r.dz);
      const score =
        open * 4 -
        inside * 2 +
        Math.cos(yaw - lit) * 0.7 +
        wide * 0.9 +
        (own.slot === r.slot ? 0 : Math.cos(yaw - back) * 0.5);
      if (score > best.score) best = { yaw, score };
    }
    return { yaw: best.yaw, from: new Vector3(r.x, r.y, r.z) };
  }

  private podium(i: number, u: number, aspect: number): Take {
    const team = this.team(i);
    const c = this.home(team);
    const both = this.shared(team);
    const own = bySlot(this.cast, this.slots[i]!)!;
    const crew = this.cast.fighters.filter((f) => f.team === team);
    const p = both ? c : this.post(c, own, "podium");
    const k = smooth(u / 62);
    const later = this.drawsNear ? smooth((u - (CLOSING - VERDICT)) / 50) : 0;
    const yaw = c.yaw + mix(0.62, 0.17, k) + Math.sin(Math.max(0, u - 60) * 0.0052) * 0.13;
    const far = mix(22, 38, k) + (both ? 9 : 0);
    const [dx, dz] = heading(yaw);
    const floor = this.ground(p.x, p.z);
    const eye = new Vector3(p.x + dx * far, 0, p.z + dz * far);
    eye.y = Math.max(surfaceAt(this.real.stage, eye.x, eye.z) + 1.8, floor + mix(3.4, 4.6, k));
    const bearing = (x: number, z: number, pad: number): number =>
      Math.atan2((x - eye.x) * dz - (z - eye.z) * dx + pad, (eye.x - x) * dx + (eye.z - z) * dz);
    const [s, n] = heading(c.yaw);
    const edge = this.edge(team) - this.words[this.result(i)].width;
    const word = bearing(c.x + n * edge - s * WORD.back, c.z - s * edge - n * WORD.back, 0);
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
