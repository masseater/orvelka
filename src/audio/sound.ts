import { Seams, eager, whole } from "#/effects/index.ts";
import { PERIL } from "#/hud/index.ts";
import { CUT } from "#/lettering/index.ts";
import { DEG } from "#/math.ts";
import {
  UKEMI,
  aimedAt,
  armored,
  bySlot,
  groundAt,
  isHeavyStage,
  isReacting,
  isStray,
  legOf,
  legsOf,
  limp,
  meleeOf,
  rouseIn,
  shotsOf,
  spec,
  stageOf,
  stageTiming,
  trace,
  turnsAt,
  weigh,
  type Fighter,
  type Leg,
  type Shot,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import type { Threat } from "#/threats/index.ts";
import {
  MACHINES,
  STAGES,
  SYSTEM,
  type Grip,
  type Legs,
  type Look,
  type ShotSpec,
} from "#/tuning/index.ts";
import { Ails, slammed } from "./ails.ts";
import { Bank, RATE, type Cue, type Lane, type Voice } from "./bank.ts";
import { BLIPS, type Blip } from "./blips.ts";
import { LOAD, barrel, giant, isFlash, pitchInRow, sprung } from "./guns.ts";
import { burning, clutches, impactOf, lapped, moored, whirled } from "./impact.ts";
import { Music } from "./music.ts";
import type { SoundName } from "./names.ts";
import { STUFF } from "./rubble.ts";
import { Siren, type Attack } from "./siren.ts";

export interface Ear {
  slot: number;
  heading: number;
  bias: number;
}

export interface Body {
  slot: number;
  heat: number;
  plant: boolean;
  shove: number;
  dock: "arm" | "barrel" | null;
  x: number;
  y: number;
  z: number;
}

export interface StageCue {
  name: string;
  slot?: number;
  k: number;
}

interface Place {
  pan: number;
  far: number;
  vol: number;
}

interface Stream {
  voice: Voice;
  tone: BiquadFilterNode;
  pan: StereoPannerNode;
}

type Rank = "key" | "own" | "afar" | "aimed" | "near" | "far";
type Say = (name: SoundName, e: SimEvent, rank: Rank, cue?: Cue, wet?: number) => Voice | null;

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const PRESENCE = { near: 0.86, far: 0.48 } as const;
const AIMED = { least: 0.8, far: 0.12, reach: 70 };
const AFAR = { least: 0.55, from: 20 };
const PLATE = { rate: 1.32, gain: 0.72, burst: { rate: 1.5, gain: 0.8 } };
const LURK = { slow: 0.42, quick: 0.1, rate: 1.1, rise: 0.4, gain: 0.45, swell: 0.55 };
const REAR = 0.7;
const SELF = 0.85;
const FRONT = 1.2;
const GLARE = { frequency: 3200, gain: -6, q: 0.6 };
const LATCH = { frames: 30, clicks: 0.4 };
const LINGER = 0.05;
const RUSH = { gap: 6, most: 8 };
const RUNGS = [100, 50] as const;
const REFUEL = 600;
const JET = {
  own: { gain: 0.32, ease: 0.9, haste: 0.8 },
  other: { gain: 0.21, ease: 1.3, haste: 0 },
};
const HASTE = { rest: 1.9, span: 2.1, least: -0.2, pitch: 0.24, tone: 3400 };
const SPURT = { slow: 2, span: 2.4 };
const SHIP = { own: 0.29, other: 0.24, yield: 0.5 };
const HOLD: Partial<Record<Look, number>> = { tracer: 0.028, missile: 0.07, fin: 0.05, claw: 0.1 };
const DOCK = {
  gap: 0.12,
  watched: 1.3,
  arm: { rate: 1, gain: 1 },
  barrel: { rate: 1.25, gain: 0.7 },
} as const;
const HUGE: Partial<Record<Look, { from: number; rate: number }>> = {
  claw: { from: 4, rate: 0.76 },
  beam: { from: 2, rate: 0.84 },
  bolt: { from: 2, rate: 0.84 },
};
const DRUM = { free: 4 };
const SKIRT = { reach: 15, slack: 1.6, gap: 0.06, least: 0.45, keep: 512 };
const PARKED: ReadonlySet<string> = new Set(["laser", "mine", "wall", "drone", "fog", "pool"]);
const BLOW = {
  accent: 0.6,
  climb: 0.025,
  deep: 0.12,
  body: 0.65,
  solid: 60,
  most: 110,
  plain: 0.6,
  least: 0.15,
};
const BEAT = { topple: 0.05, sever: 0.04, grasp: 0.05, drag: 0.1, held: 0.5 };
const GRASP = {
  lift: "clinch",
  grab: "clinch",
  drag: "clinch",
  skewer: "skewer",
} as const satisfies Record<Exclude<Grip["how"], "swing">, SoundName>;
const BOUND = { least: 12, full: 44, most: 0.8, gap: 0.15 };
const CAUGHT = {
  [UKEMI.spot]: "recover",
  [UKEMI.leap]: "recover",
  [UKEMI.slide]: "skid",
  [UKEMI.kneel]: "kneel",
} as const satisfies Record<number, SoundName>;
const TRIM = 0.94;
const TOLL = { lull: 0.09, most: 0.34, yield: 0.5, hold: 0.42, twice: 0.24 };
const HUSH = { rest: 0.1, muffle: 500, back: 0.05 };
const ALARM = {
  shot: { name: "alertShot", gain: 1.1, again: 0.075 },
  missile: { name: "alertMissile", gain: 1.5, again: 0.19 },
  laser: { name: "warnLaser", gain: 1.8, again: 0.12 },
  melee: { name: "warnMelee", gain: 1.5, again: 0 },
} as const satisfies Record<Attack, { name: SoundName; gain: number; again: number }>;
const RAISE = { far: 0.8, now: 1.05 };
const HOME = [0, -3, 2] as const;
const TUNED: ReadonlySet<SoundName> = new Set<SoundName>([
  "cancel",
  "chop",
  "counter",
  "sever",
  "calm",
  "call",
  "wave",
  "lens",
  "pool",
  "gauge",
  "time",
  "count",
  "verge",
]);
const FOURTH_DOWN = 0.75;
const THIRD_UP = 1.2;
const SEAM = {
  enter: { tune: THIRD_UP, gain: 0.7 },
  fall: { tune: FOURTH_DOWN, gain: 0.85 },
} as const;
const APART = 0.22;
const AIM = 16;
const SWELL = { least: 0.6, most: 1.6 };
const OMENS = [
  { name: "gather", frames: 34, of: (s) => s.look === "pulse" },
  { name: "brim", frames: 42, of: (s) => giant(s) === "unleash" },
] as const satisfies { name: SoundName; frames: number; of: (s: ShotSpec) => boolean }[];
const LANDING: Partial<Record<Look, SoundName>> = { hook: "moor" };
const REEL = { fast: 0.09, soft: 0.6, slow: 0.82, rise: 0.2, jolt: 0.4 };
const TETHER = 0.8;
const SCRAPE = 3;
const WHIRL = { least: 12, beats: [0.06, 0.12, 0.18], rate: 0.8, rise: 0.05, gain: 0.8 };
const HEAVY: ReadonlySet<string> = new Set<Look>(["lob", "claw"]);
const PLANT: Partial<Record<Look, { rate: number; gain: number }>> = {
  spear: { rate: 1, gain: 1.3 },
  needle: { rate: 1.5, gain: 0.8 },
};
const EMBER = {
  gain: { blaze: 0.46, boat: 0.4 } as Partial<Record<Look, number>>,
  fresh: 12,
  fade: 24,
  most: 5,
  gap: 0.06,
};
const BRACED = { gap: 0.12, dull: 0.62 };
const TURN = { frames: 22, least: 0.75, most: 1.35, launch: 0.7 };
const LEAP = 1;
const RAZE = {
  chip: 0.11,
  fall: 0.07,
  even: 30,
  sink: 0.25,
  high: 1.2,
  low: 0.82,
  gain: 1.45,
  light: 0.7,
  heavy: 1.2,
  full: 120,
};
const HALL_WET = [0.2, 0.42, 0.4];
const AIR = ["air0", "air1", "air2"] as const;
const OPENING = ["sweep", "drop", "pose"] as const;
const looms =
  (w: World, by: Fighter) =>
  ({ slot }: Ear): boolean => {
    const f = bySlot(w, slot)!;
    return f.team !== by.team && Math.hypot(f.x - by.x, f.y - by.y, f.z - by.z) < AIMED.reach;
  };
const thrown = (w: World, e: SimEvent) =>
  w.shots
    .filter((s) => s.owner === e.b && s.spec.look === e.s)
    .toSorted((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))[0];
const prey = (w: World, s: Shot): Fighter | undefined =>
  w.fighters
    .filter((f) => f.team !== s.team && f.hp > 0)
    .toSorted((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0];
const spotted = (s: Shot): SimEvent => ({
  t: "blast",
  a: s.owner,
  b: -1,
  x: s.x,
  y: s.y,
  z: s.z,
  v: 0,
  s: "",
});
const gait = (f: Fighter | undefined): Legs => legsOf(MACHINES[f?.machine ?? 0]!, f?.mode ?? 0);
const bulk = (s: ShotSpec | undefined): number => {
  const h = s && HUGE[s.look];
  return h && s.radius >= h.from ? h.rate : 1;
};
const doing = (f: Fighter): string | undefined => (f.action ?? meleeOf(f))?.id;
const moveOf = (f: Fighter): string => `${doing(f)}|${f.meleeStage}|${limp(f) ? f.reaction : ""}`;
const scrapes = (w: World, { x, y, z }: Fighter): boolean =>
  y - groundAt(w.stage, x, z, y) < SCRAPE;
const reeling = (f: Fighter): boolean => (stageOf(f)?.path?.spin ?? 0) >= 1;
const here = (f: Fighter): SimEvent => ({
  t: "swing",
  a: f.slot,
  b: -1,
  x: f.x,
  y: f.y,
  z: f.z,
  v: 1,
  s: "",
});
const weight = (f: Fighter | undefined): number => 0.9 + 0.18 * gait(f).light;
const spotOf = (leg: Leg, at: number): number[] => {
  const [turn, out, up] = trace(leg, at);
  return [Math.sin(turn * DEG) * out, up, Math.cos(turn * DEG) * out];
};
const boundOf = (f: Fighter): number => {
  const d = meleeOf(f)!;
  const leg = legOf(d, f.meleeStage);
  if (!leg) return 0;
  const from = spotOf(leg, 1 - d.stages[f.meleeStage]!.start);
  return Math.hypot(...spotOf(leg, 0).map((v, i) => v - from[i]!));
};

export class Sound {
  private made: AudioContext | null = null;
  private ctx: AudioContext | null = null;
  readonly music = new Music();
  private desk = new Bank(["cues"]);
  bank = new Bank(
    ["sfx", "more"],
    this.desk.opened.catch(() => undefined).then(() => this.music.prime("menu")),
  );
  private out!: GainNode;
  private key!: GainNode;
  private own!: GainNode;
  private hum!: GainNode;
  field!: GainNode;
  private veil!: BiquadFilterNode;
  private sfx!: GainNode;
  private ui!: GainNode;
  private hall!: ConvolverNode;
  private wet!: GainNode;
  private berth = -1;
  private jets = new Map<number, Stream & { ship: Voice | null }>();
  private fires = new Map<number, Stream & { seen: number }>();
  private lasers = new Map<
    number,
    { voices: Voice[]; vast: boolean; born: number; seen: number }
  >();
  private air: Voice | null = null;
  private readonly sirens: Siren[] = [];
  private recent = new Map<string, number>();
  private rung = new Map<number, number>();
  private toll = new Map<number, { full: boolean; twice: boolean; since: number }>();
  private imperiled = new Set<number>();
  private struck = -9;
  private skirted = new Set<number>();
  private dry = new Set<number>();
  private held = new Map<string, number>();
  private strides = new Map<number, string>();
  private reels = new Map<number, { move: string; upto: number }>();
  private clasps = new Map<number, number>();
  private winding = new Map<string, Voice>();
  private wound: { slot: number; voice: Voice; move: string; until: number }[] = [];
  private roused = new Set<number>();
  private boards = new Map<number, number>();
  private readonly seams = new Seams();
  private readonly ails = new Ails();
  private bell = Infinity;
  private heard = 0;
  private run = 0;
  private away = false;
  private late = false;
  private scene: Voice[] = [];
  private fatal: Voice | null = null;
  volume = { sfx: 0.8, music: 0.55 };

  constructor() {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.jets.size) this.away = true;
    });
  }

  get state(): string {
    return this.ctx?.state ?? "none";
  }

  get opened(): Promise<unknown> {
    return Promise.all([this.desk.opened, this.bank.opened]);
  }

  prepare(): AudioContext {
    return (this.made ??= new AudioContext({ latencyHint: "interactive", sampleRate: RATE }));
  }

  start(): void {
    const c = this.prepare();
    if (c.state !== "running") void c.resume();
    if (this.ctx) return;
    this.ctx = c;
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 3;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.11;
    const trim = c.createGain();
    trim.gain.value = TRIM;
    limiter.connect(trim).connect(c.destination);
    this.out = c.createGain();
    this.out.gain.value = 0.7;
    this.out.connect(limiter);
    this.sfx = c.createGain();
    this.ui = c.createGain();
    this.key = c.createGain();
    this.key.gain.value = FRONT;
    this.own = c.createGain();
    this.hum = c.createGain();
    this.field = c.createGain();
    this.veil = c.createBiquadFilter();
    this.veil.type = "lowpass";
    this.veil.frequency.value = 20000;
    this.key.connect(this.sfx);
    const self = c.createGain();
    self.gain.value = SELF;
    this.own.connect(self).connect(this.sfx);
    this.hum.connect(this.veil);
    const rear = c.createGain();
    rear.gain.value = REAR;
    this.field.connect(rear).connect(this.veil).connect(this.sfx);
    const glare = c.createBiquadFilter();
    glare.type = "peaking";
    glare.frequency.value = GLARE.frequency;
    glare.gain.value = GLARE.gain;
    glare.Q.value = GLARE.q;
    this.sfx.connect(glare).connect(this.out);
    this.ui.connect(this.out);
    this.hall = c.createConvolver();
    this.hall.normalize = false;
    this.wet = c.createGain();
    this.wet.gain.value = 0;
    this.hall.connect(this.wet).connect(this.sfx);
    this.music.join(c, this.out);
    this.apply();
  }

  rest(on: boolean): void {
    void (on ? this.ctx?.suspend() : this.ctx?.resume());
  }

  apply(): void {
    if (!this.ctx) return;
    this.sfx.gain.value = this.volume.sfx * 1.2;
    this.ui.gain.value = this.volume.sfx * 1.1;
    this.music.level = this.volume.music;
  }

  private room(k: number): void {
    if (this.berth === k || !this.bank.ready || !this.ctx) return;
    this.berth = k;
    this.hall.buffer = this.bank.hall(this.ctx, k % HALL_WET.length);
    this.wet.gain.value = HALL_WET[k % HALL_WET.length]! * 0.36;
    if (this.air) this.bank.end(this.air, this.ctx, 0.3);
    this.air = this.bank.play(this.ctx, AIR[k % AIR.length]!, this.sfx, { gain: 0.5, loop: true });
  }

  bus(p: Place, to: AudioNode, wet = 1): Lane {
    const c = this.ctx!;
    const pan = c.createStereoPanner();
    pan.pan.value = clamp(p.pan, -1, 1);
    const nodes: AudioNode[] = [pan];
    let head: AudioNode = pan;
    if (p.far > 0.04) {
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 900 + 15000 * (1 - p.far) ** 2.2;
      f.connect(pan);
      nodes.push(f);
      head = f;
    }
    pan.connect(to);
    if (wet > 0) {
      const s = c.createGain();
      s.gain.value = wet * (0.6 + p.far * 1.6);
      pan.connect(s).connect(this.hall);
      nodes.push(s);
    }
    return { head, nodes };
  }

  private once(key: string, gap: number): boolean {
    const t = this.ctx!.currentTime;
    if (t - (this.recent.get(key) ?? -9) < gap) return false;
    this.recent.set(key, t);
    return true;
  }

  private lasts(key: string, gap: number): boolean {
    const t = this.ctx!.currentTime;
    const since = t - (this.recent.get(key) ?? -9);
    this.recent.set(key, t);
    return since < gap;
  }

  private crowded(): boolean {
    const now = performance.now();
    this.run = now - this.heard < RUSH.gap ? this.run + 1 : 0;
    this.heard = now;
    if (!this.run) {
      this.late = this.away;
      this.away = false;
    }
    return this.late || this.run > RUSH.most;
  }

  private dip(node: AudioParam, to: number, hold: number, back: number): void {
    const t = this.ctx!.currentTime;
    node.cancelScheduledValues(t);
    node.setTargetAtTime(to, t, 0.008);
    node.setTargetAtTime(node === this.veil.frequency ? 20000 : 1, t + hold, back);
  }

  private makeWay(depth: number, hold: number): void {
    this.dip(this.field.gain, depth, hold, 0.12);
    this.dip(this.hum.gain, depth, hold, 0.16);
    this.dip(this.own.gain, Math.sqrt(depth), hold, 0.1);
  }

  private hush(seconds: number): void {
    for (const { gain } of [this.field, this.hum, this.own])
      this.dip(gain, HUSH.rest, seconds, HUSH.back);
    this.dip(this.veil.frequency, HUSH.muffle, seconds, HUSH.back);
    this.music.dip(HUSH.rest * 3, seconds);
  }

  private locate(w: World, ears: Ear[]): (x: number, y: number, z: number) => Place {
    return (x, y, z) => {
      let best = { pan: 0, far: 1, vol: 0 };
      for (const e of ears) {
        const f = bySlot(w, e.slot)!;
        const d = Math.hypot(x - f.x, y - f.y, z - f.z);
        const b = Math.atan2(x - f.x, z - f.z) - e.heading;
        const vol = 1 / (1 + (d / 78) ** 1.35);
        const back = d > 12 && Math.cos(b) < -0.2 ? 0.16 : 0;
        if (vol > best.vol)
          best = {
            pan: d < 8 ? e.bias : clamp(-Math.sin(b) * Math.min(1, d / 34) * 0.85 + e.bias, -1, 1),
            far: clamp(d / 300 + back, 0, 0.85),
            vol,
          };
      }
      return best;
    };
  }

  battle(w: World, ears: Ear[], threats: Threat[][], bodies: Body[]): void {
    const c = this.ctx;
    if (!c || c.state !== "running" || !this.bank.ready) return;
    this.room(w.setup.stage);
    this.music.clear();
    const crowded = this.crowded();
    const place = this.locate(w, ears);
    const tune = this.tune(w);
    const mine = (s: number): boolean => ears.some((e) => e.slot === s);
    const say: Say = (name, e, rank, cue = {}, wet = 1) => {
      if (crowded) return null;
      const own = rank === "key" || rank === "own";
      const aimed = rank === "aimed";
      const least = aimed ? AIMED.least : rank === "afar" ? AFAR.least : 0;
      const from = place(e.x, e.y, e.z);
      const at = aimed ? { ...from, far: Math.min(from.far, AIMED.far) } : from;
      const side =
        ears.length > 1
          ? (ears.find((q) => q.slot === e.a || q.slot === e.b)?.bias ?? 0) * 0.8
          : rank === "key"
            ? at.pan * 0.4
            : 0;
      const gain =
        (cue.gain ?? 1) *
        (own ? 1 : least ? Math.max(least, at.vol) : at.vol * PRESENCE[rank as "near" | "far"]);
      if (gain < 0.035) return null;
      if (rank === "key") this.struck = c.currentTime;
      return this.bank.play(
        c,
        name,
        this.bus(
          own ? { pan: side, far: 0, vol: 1 } : at,
          rank === "key" || aimed ? this.key : own ? this.own : this.field,
          wet * (own || aimed ? 0.5 : 1),
        ),
        TUNED.has(name)
          ? { ...cue, rate: 1, tune: tune * (cue.tune ?? 1), gain }
          : { ...cue, gain },
      );
    };
    for (const e of w.events) {
      const tie = this.seams.hear(w, e);
      if (crowded && e.t !== "over") continue;
      if (e.t === "chip" || e.t === "crumble") {
        this.raze(w, e, mine, say);
        continue;
      }
      this.tell(w, e, mine, say, ears);
      if (
        mine(e.a) &&
        !(e.t === "cancel" && e.v) &&
        (tie === "enter" || tie === "fall") &&
        this.once(`seam${e.a}`, 0.1)
      )
        say("chop", e, "own", SEAM[tie]);
    }
    this.seams.tick(w);
    for (const f of w.fighters) {
      this.stride(f, mine, say);
      this.reel(f, mine, say);
      this.ail(w, f, mine, say);
      this.clasps.set(f.slot, f.grippedBy);
    }
    this.spill(w);
    for (const h of bodies) this.jet(h, bySlot(w, h.slot)!, place, mine(h.slot), say);
    this.beams(w, place, mine);
    this.embers(w, place, mine, say);
    this.lurk(w, mine, say);
    this.clad(w, mine, say);
    if (!crowded) this.alarms(w, ears, threats);
    if (!crowded) this.skirt(w, ears);
    this.clock(w, ears, crowded);
    this.music.heat = this.pressure(w, ears);
  }

  private tell(w: World, e: SimEvent, mine: (s: number) => boolean, say: Say, ears: Ear[]): void {
    const own = mine(e.a);
    const ours = own || (mine(e.b) && !isStray(w, e));
    const actor = bySlot(w, e.a);
    const toMe = actor !== undefined && mine(aimedAt(actor));
    const act: Rank = own ? "own" : "far";
    const deed: Rank = own ? "own" : toMe ? "near" : "far";
    const blow: Rank = ours ? "key" : "far";
    const news: Rank = ours ? "key" : "near";
    const heft = weight(actor);
    switch (e.t) {
      case "shoot": {
        const [source, look] = e.s.split("|") as [string, Look];
        const shot = w.shots.find((s) => s.id === e.b);
        const vast = giant(shot?.spec);
        const loose =
          shot && shot.bearer < 0 && actor && Math.hypot(e.x - actor.x, e.z - actor.z) > AFAR.from;
        const rank = !loose
          ? deed
          : own
            ? "afar"
            : sprung(shot.spec) && mine(shot.target)
              ? "aimed"
              : deed;
        const size = bulk(shot?.spec);
        if (vast) say(vast, e, own ? "own" : "near");
        else if (look === "laser")
          this.follow(actor, say(barrel(source, look), e, rank), (shot?.spec.life ?? 0) / 60);
        else if (this.once(`sh${look}${size}${e.a}`, HOLD[look] ?? 0.045))
          say(barrel(source, look, shot?.spec), e, rank, {
            rate: heft * (LOAD[source] ?? 1) * size * pitchInRow(actor, source),
          });
        break;
      }
      case "seek": {
        const [source, look] = e.s.split("|") as [string, Look];
        if (!this.once(`seek${e.a}`, HOLD[look] ?? 0.045)) break;
        const shot = w.shots.find((s) => s.id === e.b);
        const wait = shot
          ? (shot.spec.phases?.find((p) => p.from > shot.age)?.from ?? shot.age) - shot.age
          : 0;
        say("seek", e, own ? "own" : shot && mine(shot.target) ? "aimed" : "far", {
          rate: wait ? clamp(TURN.frames / wait, TURN.least, TURN.most) : 1,
        });
        if (wait)
          say(barrel(source, look), e, deed, { rate: heft, gain: TURN.launch, at: wait / 60 });
        break;
      }
      case "hit": {
        const { might, climb, heft: size, shot } = weigh(w, e);
        const heavy = size === "heavy";
        const light = size === "light";
        const [fresh, louder] = [
          this.once(`hit${e.a}`, 0.03),
          heavy && this.once(`deep${e.a}`, 0.03),
        ];
        if (!fresh && !louder) break;
        const kind = impactOf(e.s, bySlot(w, e.b)?.meleeStage ?? 0, shot);
        const burnt =
          shot?.kind === "laser" && kind === "scorch" && this.lasts(`burn${e.a}`, 0.15) && !heavy;
        const edge = !shot && (kind === "cut" || kind === "bash");
        const mass = heavy
          ? 1
          : clamp((might - BLOW.solid) / (BLOW.most - BLOW.solid), 0, BLOW.plain);
        const rate = edge ? 1 + BLOW.climb * climb * (1 - mass) - BLOW.deep * mass : 1;
        const firm = actor !== undefined && actor.hp > 0 && !isReacting(actor) && armored(actor);
        const dull = firm ? BRACED.dull : 1;
        const how = actor?.grip?.how;
        if (firm && this.once(`brace${e.a}`, BRACED.gap)) say("brace", e, blow);
        if (own) {
          this.makeWay(heavy ? 0.3 : light ? 0.62 : 0.45, light ? 0.06 : 0.12);
          if (heavy) this.dip(this.veil.frequency, 900, 0.2, 0.18);
          this.music.dip(heavy ? 0.4 : light ? 0.8 : 0.65, light ? 0.1 : 0.18);
          if (!burnt)
            say(heavy ? "maul" : "hurt", e, "key", {
              gain: dull * (light ? 0.55 : clamp(0.7 + might / 150, 0.75, 1.15)),
            });
          if (kind !== "hit" && kind !== "bash")
            say(burnt ? "singe" : kind, e, "key", {
              rate,
              gain: dull * (kind === "snare" ? 1 : light ? 0.8 : BLOW.accent),
            });
        } else {
          const deep = heavy && (kind === "hit" || kind === "scorch");
          if (ours) {
            this.makeWay(heavy ? 0.35 : 0.5, heavy ? 0.12 : 0.07);
            this.music.dip(heavy ? 0.6 : 0.8, 0.1);
          }
          say(deep ? (kind === "scorch" ? "melt" : "crush") : burnt ? "singe" : kind, e, blow, {
            rate,
            gain: dull * (how === "swing" ? REEL.jolt : 1) * clamp(0.72 + might / 200, 0.72, 1.15),
          });
          if (ours && edge && mass > BLOW.least)
            say("crush", e, blow, { gain: dull * BLOW.body * mass });
        }
        if (
          !shot &&
          moored(e.s, bySlot(w, e.b)?.meleeStage ?? 0) &&
          this.once(`links${e.b}`, BEAT.held)
        )
          say("links", e, blow, { rate: weight(bySlot(w, e.b)), gain: TETHER });
        const kept = how && this.clasps.get(e.a) === actor!.grippedBy;
        if (
          !kept &&
          how !== "swing" &&
          (how || clutches(e.s)) &&
          this.once(`grasp${e.a}`, BEAT.held)
        ) {
          say(how ? GRASP[how] : "clinch", e, blow, { at: BEAT.grasp });
          if (how === "drag" && scrapes(w, actor!))
            say("skid", e, blow, { rate: weight(bySlot(w, actor!.grippedBy)), at: BEAT.drag });
        }
        break;
      }
      case "guard":
      case "deflect":
        if (!this.once(`gd${e.a}`, 0.05)) break;
        if (ours) this.makeWay(0.55, 0.06);
        if (e.t === "deflect" && !actor?.action?.barrier) say("guard", e, blow, PLATE);
        else say(e.t, e, blow);
        break;
      case "counter":
      case "clash":
        if (ours) this.makeWay(0.4, 0.14);
        say(e.t, e, news);
        break;
      case "blast": {
        const heap =
          LANDING[e.s as Look] ??
          w.shots
            .filter((s) => s.owner === e.b && !s.age && s.spec.kind === "drone")
            .map((s) => LANDING[s.spec.look])[0];
        if (heap) say(heap, e, "near", { gain: 1.2 });
        say(e.v >= 9 ? "boom" : "blast", e, "near", { gain: clamp(0.7 + e.v / 24, 0.7, 1.2) });
        break;
      }
      case "wall": {
        const plant = PLANT[e.s as Look];
        if (HEAVY.has(e.s)) say("thud", e, "near", { gain: 1.5 });
        else if (!this.once(e.v ? "hop" : "wall", 0.035)) break;
        else if (e.v) say(giant(thrown(w, e)?.spec) ? "plunge" : "hop", e, "near");
        else if (plant) say("stick", e, "near", plant);
        else say("tick", e, "far");
        break;
      }
      case "fizzle": {
        const rank = ours ? "near" : "far";
        if (e.s === "lens") say("shatter", e, rank, { gain: 1.1 });
        else say("wreck", e, rank, e.s === "wall" ? { gain: 1.1 } : { rate: 1.32, gain: 0.75 });
        break;
      }
      case "call":
        if (this.once(`call${e.a}`, 0.1)) say("call", e, own ? "own" : "near");
        break;
      case "leave":
        if (!this.once(`leave${e.a}${e.v}`, 0.1)) break;
        if (e.v === 1) say("wreck", e, "near", { gain: 1.1 });
        else say("gone", e, act, { gain: 0.8 });
        break;
      case "recall":
        if (this.once(`recall${e.a}`, 0.1)) say("gone", e, act, { gain: 0.6 });
        break;
      case "cancel":
        if (!e.v) break;
        if (own) this.makeWay(0.6, 0.08);
        say("chop", e, own ? "key" : deed);
        break;
      case "kill":
        if (ours) this.makeWay(0.25, 0.3);
        this.fatal = say("kill", e, news, { gain: ours ? 1 : 1.5 });
        this.music.dip(0.3, 0.7);
        if (own) this.dip(this.veil.frequency, 700, 0.5, 0.4);
        break;
      case "dash": {
        const spurt = clamp((gait(actor).dash - SPURT.slow) / SPURT.span, 0, 1);
        say("dash", e, act, { rate: heft * (0.92 + spurt * 0.14), gain: 0.62 + spurt * 0.34 });
        break;
      }
      case "step":
        if (e.v) say("cancel", e, act);
        else say("step", e, act, { rate: heft * (0.86 + gait(actor).snap * 0.14) });
        break;
      case "jump":
        if (e.v)
          say(
            "vault",
            e,
            act,
            e.v === 2 ? { rate: heft * 1.2, gain: 0.8 } : { rate: heft, gain: 0.95 },
          );
        else say("jump", e, act, { rate: heft, gain: 0.7 });
        break;
      case "land":
        say(e.v ? "stomp" : "land", e, own ? "own" : e.v && toMe ? "near" : "far", { rate: heft });
        break;
      case "morph":
        say(e.v ? "fold" : "unfold", e, own ? "own" : e.v && toMe ? "near" : "far", { rate: heft });
        break;
      case "skip":
        say(
          MACHINES[actor?.machine ?? 0]!.skip ? "skim" : "bound",
          e,
          own ? "own" : toMe ? "near" : "far",
          { rate: heft },
        );
        break;
      case "down":
        if (actor && slammed(actor)) say("pound", e, this.victim(actor, mine), { rate: heft });
        else say("down", e, deed);
        break;
      case "forced":
        if (ours)
          say("topple", e, "key", { pick: this.tonic(w), gain: own ? 0.7 : 0.95, at: BEAT.topple });
        break;
      case "cut":
        if (own) say("sever", e, "own", { at: BEAT.sever });
        break;
      case "wake":
        say("wake", e, act, { gain: 0.8 });
        break;
      case "ukemi": {
        const watched = toMe || w.fighters.some((f) => mine(f.slot) && aimedAt(f) === e.a);
        say(CAUGHT[e.v as keyof typeof CAUGHT], e, own ? "own" : watched ? "near" : "far", {
          rate: heft,
          gain: own ? 1.15 : watched ? 1.3 : 1,
        });
        break;
      }
      case "swing": {
        const from = e.a < 0 ? "near" : deed;
        const blow = actor?.action?.blow;
        if (actor && (doing(actor) !== e.s || reeling(actor))) break;
        const lands = Math.max(0, e.v - 1) / 60;
        const swish = (name: SoundName, cue: Cue & { crest: number }): void =>
          this.follow(actor, say(name, e, from, cue), cue.crest);
        swish(actor?.meleeKey && !isHeavyStage(actor) ? "swing" : "heave", {
          rate: heft,
          crest: lands,
        });
        if (actor && whirled(e.s, actor.meleeStage))
          this.follow(actor, say("links", e, from, { rate: heft }));
        if (blow && !blow.hits && blow.active >= WHIRL.least && blow.arc >= Math.PI)
          for (const [k, after] of WHIRL.beats.entries())
            swish("swing", {
              rate: heft * (WHIRL.rate + WHIRL.rise * k),
              gain: WHIRL.gain,
              crest: lands + after,
            });
        break;
      }
      case "empty":
        if (own) say("empty", e, "own", {}, 0);
        break;
      case "load":
        if (own || toMe)
          say(e.v ? "ram" : "breech", e, own ? "own" : "near", { rate: heft, gain: own ? 1 : 1.4 });
        break;
      case "charge":
        if (
          !e.v &&
          this.brew(e, actor, own, toMe || (actor !== undefined && ears.some(looms(w, actor))), say)
        )
          break;
        if (!e.v && (actor?.action?.glide?.lift ?? 0) >= LEAP)
          say("vault", e, act, { rate: heft, gain: 0.95 });
        else if (!own) break;
        else if (e.v) say("dash", e, "own", { rate: heft * 1.14, gain: 0.6 });
        else if ((actor?.action?.start ?? 0) >= AIM) say("aim", e, "own", { gain: 0.8 });
        break;
      case "burst": {
        const held = w.halt / 60;
        if (held) {
          this.hush(held);
          say("hoist", e, "key");
          say(
            "burst",
            e,
            "key",
            { gain: own ? 1 : 0.85, pick: this.tonic(w), at: CUT.click / 60 },
            1.4,
          );
          say("erupt", e, own ? "key" : "aimed", { at: held });
          break;
        }
        if (own) this.makeWay(0.45, 0.5);
        say("burst", e, own ? "key" : "near", { gain: own ? 1 : 1.5, pick: this.tonic(w) }, 1.4);
        this.music.dip(0.45, 1.1);
        break;
      }
      case "super":
        this.brew(e, actor, own, toMe, say);
        say("finisher", e, own ? "key" : "near", { gain: own ? 1 : 1.3 }, 1.4);
        this.music.dip(0.5, 0.7);
        break;
      case "burstEnd":
        say("calm", e, act);
        break;
      case "search":
        if (own) this.bank.play(this.ctx!, "search", this.ui, { tune: this.tune(w) });
        break;
      case "order":
        if (ears.some((q) => bySlot(w, q.slot)!.team === actor?.team))
          this.bank.play(this.ctx!, "order", this.ui);
        break;
      case "mode": {
        const drum = actor && MACHINES[actor.machine]!.id === "capstan";
        if (!drum) say("mode", e, act);
        else if (e.v === DRUM.free) say("unwind", e, deed);
        else if (e.v) say("winch", e, act, { rate: 0.94 + e.v * 0.05 });
        break;
      }
      case "tow":
        say("tow", e, news);
        break;
      case "spawn":
        say("spawn", e, own ? "own" : "near", { gain: own ? 1 : 0.8 });
        break;
      case "over":
        this.music.close(this.outcome(w, ears), 2.6);
        break;
      default:
    }
  }

  private raze(w: World, e: SimEvent, mine: (s: number) => boolean, say: Say): void {
    const solid = STAGES[w.setup.stage]!.solids[e.a]!;
    const stuff = STUFF[solid.tag];
    if (!stuff || !("y1" in solid)) return;
    const rate = clamp((RAZE.even / (solid.y1 - solid.y0)) ** RAZE.sink, RAZE.low, RAZE.high);
    if (e.t === "crumble") {
      if (this.once(`fall${stuff}`, RAZE.fall))
        say(`${stuff}Fall`, e, "near", { rate, gain: RAZE.gain / rate ** 1.5 });
    } else if (this.once(`chip${e.a}`, RAZE.chip))
      say(`${stuff}Chip`, e, mine(e.b) ? "near" : "far", {
        rate,
        gain: clamp(e.v / RAZE.full, RAZE.light, RAZE.heavy),
      });
  }

  private tonic(w: World): number {
    return this.music.key < 0 ? w.setup.stage : this.music.key;
  }

  private tune(w: World): number {
    return 2 ** (HOME[this.tonic(w) % HOME.length]! / 12);
  }

  private outcome(w: World, ears: Ear[]): number {
    return w.winner === 2 ? 0 : ears.some((q) => bySlot(w, q.slot)!.team === w.winner) ? 1 : -1;
  }

  stage(cues: StageCue[], w: World, ears: Ear[]): void {
    const c = this.ctx;
    if (!c || c.state !== "running" || !this.bank.ready || !cues.length) return;
    this.room(w.setup.stage);
    const place = this.locate(w, ears);
    const mine = (s: number): boolean => ears.some((e) => e.slot === s);
    for (const q of cues) {
      const f = q.slot === undefined ? undefined : bySlot(w, q.slot);
      const own = !f || mine(f.slot);
      const p = own ? { pan: 0, far: 0, vol: 1 } : place(f.x, f.y, f.z);
      const near = own ? 1 : Math.max(0.45, p.vol);
      const say = (name: SoundName, gain: number, rate = 1, wet = 1): Voice | null =>
        this.bank.play(c, name, this.bus({ ...p, far: p.far * 0.5 }, this.key, wet), {
          gain: gain * near,
          rate,
        });
      const heft = f ? weight(f) : 1;
      const opening = OPENING.find((n) => n === q.name);
      if (opening) {
        if (opening === "sweep") this.music.rewind();
        const v = say(opening, 0.55 + q.k * 0.45, q.name === "sweep" ? 1 : heft, 1.4);
        if (v) this.scene.push(v);
      } else if (q.name === "ready") {
        for (const v of this.scene) if (v.ends > c.currentTime + 0.7) this.bank.end(v, c, 0.12);
        this.scene = [];
        this.bank.play(c, "yoi", this.ui, { tune: this.tune(w) });
      } else if (q.name === "go") {
        this.bank.play(c, "kakare", this.ui, { pick: this.tonic(w) });
        this.music.enter();
      } else if (q.name === "final") {
        if (this.fatal) this.bank.end(this.fatal, c, 0.03);
        this.fatal = null;
        say("final", 1, 1, 1.4);
        this.music.dip(0.12, 1.5);
        this.makeWay(0.4, 1.1);
      } else if (q.name === "fall") say("fall", 0.6 + q.k * 0.4, heft, 1.4);
      else if (q.name === "win" || q.name === "lose" || q.name === "draw")
        this.music.close(q.name === "win" ? 1 : q.name === "lose" ? -1 : 0, 0.03);
    }
  }

  private flow(name: SoundName, to: AudioNode): Stream | null {
    const c = this.ctx!;
    const tone = c.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 400;
    const pan = c.createStereoPanner();
    tone.connect(pan).connect(to);
    const voice = this.bank.play(
      c,
      name,
      { head: tone, nodes: [tone, pan] },
      { gain: 0, loop: true },
    );
    return voice && { voice, tone, pan };
  }

  private jet(
    h: Body,
    f: Fighter,
    place: (x: number, y: number, z: number) => Place,
    own: boolean,
    say: Say,
  ): void {
    const c = this.ctx!;
    const t = c.currentTime;
    let j = this.jets.get(h.slot);
    if (!j) {
      const stream = this.flow("boost", this.hum);
      if (!stream) return;
      j = { ...stream, ship: null };
      this.jets.set(h.slot, j);
    }
    const p = place(h.x, h.y, h.z);
    const sail = f.fold / SYSTEM.morph.foldFrames;
    const heat = Math.max(clamp(h.heat, 0, 1.25), sail * 0.6);
    const heft = weight(f);
    const jet = own ? JET.own : JET.other;
    const haste = clamp(
      (Math.hypot(f.vx, Math.max(0, f.vy), f.vz) - HASTE.rest) / HASTE.span,
      HASTE.least,
      1,
    );
    if (sail > 0)
      j.ship ??= this.bank.play(c, "cruise", { head: j.tone, nodes: [] }, { gain: 0, loop: true });
    if (j.ship) {
      j.ship.gain.gain.setTargetAtTime(sail * (own ? SHIP.own : SHIP.other * p.vol), t, 0.05);
      j.ship.node.playbackRate.setTargetAtTime(
        clamp(0.8 + Math.hypot(f.vx, f.vz) * 0.1 - f.vy * 0.08, 0.72, 1.4) * heft,
        t,
        0.09,
      );
      if (!sail) {
        this.bank.end(j.ship, c, 0.06);
        j.ship = null;
      }
    }
    j.voice.gain.gain.setTargetAtTime(
      heat ** jet.ease *
        jet.gain *
        (1 + haste * jet.haste) *
        (1 - sail * SHIP.yield) *
        (own ? 1 : p.vol),
      t,
      0.045,
    );
    j.voice.node.playbackRate.setTargetAtTime(
      (0.82 + heat * (0.42 + haste * HASTE.pitch)) * heft,
      t,
      0.07,
    );
    j.tone.frequency.setTargetAtTime(
      (420 + heat * (7600 + haste * HASTE.tone)) * (1 - p.far * 0.7),
      t,
      0.05,
    );
    j.pan.pan.setTargetAtTime(own ? 0 : p.pan, t, 0.05);
    if (!h.plant && !h.shove && !h.dock) return;
    const here: SimEvent = { t: "land", a: h.slot, b: -1, x: h.x, y: h.y, z: h.z, v: 0, s: "" };
    const rank: Rank = own ? "own" : "far";
    if (h.plant) say("walk", here, rank, { rate: heft });
    if (h.dock && this.once(`dock${h.slot}`, DOCK.gap)) {
      const { rate, gain } = DOCK[h.dock];
      say("dock", here, own ? "own" : "near", {
        rate: heft * rate,
        gain: gain * (own ? 1 : DOCK.watched),
      });
    }
    if (h.shove) say("verge", here, rank, { gain: clamp(0.6 + h.shove / 6, 0.6, 1) });
  }

  private stride(f: Fighter, mine: (s: number) => boolean, say: Say): void {
    const now = f.meleePhase === 1 ? `${f.meleeKey}${f.meleeStage}` : "";
    const was = this.strides.get(f.slot);
    this.strides.set(f.slot, now);
    if (!now || now === was) return;
    const far = boundOf(f);
    if (far < BOUND.least || !this.once(`bound${f.slot}`, BOUND.gap)) return;
    say("dash", here(f), mine(f.slot) ? "own" : mine(aimedAt(f)) ? "near" : "far", {
      rate: weight(f) * 1.14,
      gain: Math.min(1, far / BOUND.full) * BOUND.most,
    });
  }

  private reel(f: Fighter, mine: (s: number) => boolean, say: Say): void {
    if (f.hitstop) return;
    const [spun, stage] = [reeling(f), stageOf(f)];
    const every = !spun && stage?.hits && lapped(doing(f)!, f.meleeStage) ? stage.every! : 0;
    if (!spun && !every) return void this.reels.delete(f.slot);
    const [{ at, past }, move, heard] = [stageTiming(f), moveOf(f), this.reels.get(f.slot)];
    const upto = Math.min(past, f.moveFrame + SYSTEM.melee.swing.warn);
    const swish = (name: SoundName, n: number, rate: number, gain: number): void => {
      const crest = Math.max(0, n - f.moveFrame) / 60;
      this.follow(
        f,
        say(name, here(f), mine(f.slot) ? "own" : mine(aimedAt(f)) ? "near" : "far", {
          rate: weight(f) * rate,
          gain,
          crest,
        }),
        crest,
      );
    };
    for (let n = heard?.move === move ? heard.upto + 1 : 1; n <= upto; n++) {
      if (spun) {
        const [was, turns] = [turnsAt(f, n - 1), turnsAt(f, n)];
        const whip = Math.min(1, (turns - was) / REEL.fast);
        if (Math.floor(turns * 2) > Math.floor(was * 2))
          swish("heave", n, REEL.slow + REEL.rise * whip, REEL.soft + (1 - REEL.soft) * whip);
        continue;
      }
      const lap = (n - at) / every;
      if (lap > 0 && Number.isInteger(lap) && lap < stage!.hits!)
        swish("swing", n, WHIRL.rate + WHIRL.rise * (lap - 1), WHIRL.gain);
    }
    this.reels.set(f.slot, { move, upto });
  }

  private victim(f: Fighter, mine: (s: number) => boolean): "own" | "aimed" | "near" {
    return mine(f.slot) ? "own" : mine(f.lastHitBy) ? "aimed" : "near";
  }

  private ail(w: World, f: Fighter, mine: (s: number) => boolean, say: Say): void {
    const rank = this.victim(f, mine);
    for (const { name, cue, close } of this.ails.hear(w, f))
      if (!close || rank !== "near")
        this.follow(f, say(name, here(f), rank, { ...cue, rate: (cue.rate ?? 1) * weight(f) }));
  }

  private follow(f: Fighter | undefined, voice: Voice | null, after = Infinity): void {
    if (f && voice)
      this.wound.push({
        slot: f.slot,
        voice,
        move: moveOf(f),
        until: Math.min(voice.ends, this.ctx!.currentTime + after),
      });
  }

  private brew(
    e: SimEvent,
    f: Fighter | undefined,
    own: boolean,
    aimed: boolean,
    say: Say,
  ): boolean {
    const action = f?.action;
    const omen = action && OMENS.find(({ of }) => shotsOf(action).some(of));
    if (!omen) return false;
    const voice = say(omen.name, e, own ? "own" : aimed ? "aimed" : "far", {
      rate: clamp(omen.frames / action.start, SWELL.least, SWELL.most),
    });
    this.follow(f, voice);
    return true;
  }

  private spill(w: World): void {
    const c = this.ctx!;
    this.wound = this.wound.filter(({ slot, voice, move, until }) => {
      if (c.currentTime >= until) return false;
      const f = bySlot(w, slot);
      if (f && moveOf(f) === move) return true;
      this.bank.end(voice, c, 0.03);
      return false;
    });
  }

  private beams(
    w: World,
    place: (x: number, y: number, z: number) => Place,
    mine: (s: number) => boolean,
  ): void {
    const c = this.ctx!;
    const t = c.currentTime;
    for (const s of w.shots) {
      if (s.spec.kind !== "laser" || s.dead || isFlash(s.source, s.spec)) continue;
      const lit = this.lasers.get(s.id);
      if (lit) {
        lit.seen = t;
        continue;
      }
      const own = mine(s.owner);
      const p = place(s.x, s.y, s.z);
      const vast = giant(s.spec) !== null;
      const lane = (): Lane =>
        this.bus(own ? { pan: 0, far: 0, vol: 1 } : p, own ? this.own : this.field);
      const voices = [
        this.bank.play(c, "beamLoop", lane(), { gain: 0, loop: true, pick: this.tonic(w) }),
        vast ? this.bank.play(c, "torrent", lane(), { gain: 0, loop: true }) : null,
      ].filter((v) => v !== null);
      if (!voices.length) continue;
      for (const v of voices) v.gain.gain.setTargetAtTime(0.85 * (own ? 1 : p.vol), t + 0.05, 0.05);
      this.lasers.set(s.id, { voices, vast, born: t, seen: t });
    }
    for (const [id, v] of this.lasers)
      if (t - v.seen > LINGER) {
        if (v.seen - v.born > 0.12)
          this.bank.play(c, "laserOff", this.field, {
            gain: v.voices[0]!.gain.gain.value * (v.vast ? 1.3 : 1),
            ...(v.vast ? { rate: 0.72 } : {}),
          });
        for (const voice of v.voices) this.bank.end(voice, c, LINGER);
        this.lasers.delete(id);
      }
  }

  private embers(
    w: World,
    place: (x: number, y: number, z: number) => Place,
    mine: (s: number) => boolean,
    say: Say,
  ): void {
    const c = this.ctx!;
    const t = c.currentTime;
    const caught = w.shots.find(
      (s) => s.spec.cling === "foe" && s.bearer >= 0 && s.age < EMBER.fresh,
    );
    if (caught && this.once(`cling${caught.bearer}`, 1))
      say(
        barrel(caught.source, caught.spec.look),
        spotted(caught),
        mine(caught.bearer) ? "aimed" : "near",
      );
    const lit = w.shots
      .flatMap((s) => {
        const gain = s.dead ? undefined : EMBER.gain[s.spec.look];
        return gain === undefined ? [] : [{ s, gain, p: place(s.x, s.y, s.z) }];
      })
      .toSorted((a, b) => b.p.vol - a.p.vol)
      .slice(0, EMBER.most);
    for (const { s, gain, p } of lit) {
      let v = this.fires.get(s.id);
      if (!v) {
        const stream = this.flow("blaze", this.field);
        if (!stream) continue;
        v = { ...stream, seen: t };
        this.fires.set(s.id, v);
        if (s.spec.look === "blaze" && s.age < EMBER.fresh && this.once("kindle", EMBER.gap))
          say("kindle", spotted(s), "near");
      }
      v.seen = t;
      v.voice.gain.gain.setTargetAtTime(
        gain * p.vol * Math.min(1, (s.spec.life - s.age) / EMBER.fade),
        t,
        0.08,
      );
      v.tone.frequency.setTargetAtTime(900 + 9000 * (1 - p.far) ** 2.2, t, 0.05);
      v.pan.pan.setTargetAtTime(p.pan, t, 0.05);
    }
    for (const [id, v] of this.fires)
      if (t - v.seen > LINGER) {
        this.bank.end(v.voice, c, LINGER);
        this.fires.delete(id);
      }
  }

  private lurk(w: World, mine: (s: number) => boolean, say: Say): void {
    const [keen] = w.shots
      .flatMap((s) => {
        const k = s.spec.wary && !s.dead && mine(prey(w, s)?.slot ?? -1) ? eager(w, s) : 0;
        return k > 0 ? [{ s, k }] : [];
      })
      .toSorted((a, b) => b.k - a.k);
    if (!keen || !this.once("lurk", LURK.slow + (LURK.quick - LURK.slow) * keen.k)) return;
    const { s, k } = keen;
    say(barrel(s.source, s.spec.look), spotted(s), "aimed", {
      rate: LURK.rate + LURK.rise * k,
      gain: LURK.gain + LURK.swell * k,
    });
  }

  private clad(w: World, mine: (s: number) => boolean, say: Say): void {
    const worn = w.shots.filter((s) => s.bearer >= 0 && s.spec.kind === "wall" && !s.dead);
    for (const s of worn)
      if (
        whole(s, s.hp) < (this.boards.get(s.id) ?? 0) &&
        this.once(`board${s.id}${whole(s, s.hp)}`, 1)
      )
        say("wreck", spotted(s), mine(s.bearer) ? "own" : "near", PLATE.burst);
    this.boards = new Map(worn.map((s) => [s.id, whole(s, s.hp)]));
  }

  private skirt(w: World, ears: Ear[]): void {
    for (const s of w.shots) {
      if (s.dead || PARKED.has(s.spec.kind) || this.skirted.has(s.id)) continue;
      const v = Math.hypot(s.vx, s.vy, s.vz);
      if (v < 1) continue;
      for (const e of ears) {
        const f = bySlot(w, e.slot)!;
        if (f.team === s.team || f.hp <= 0 || s.hitMask & (1 << f.slot)) continue;
        const [x, y, z] = [s.x - f.x, s.y - f.y - SYSTEM.body.center, s.z - f.z];
        const past = (x * s.vx + y * s.vy + z * s.vz) / v;
        if (past < 0 || past > v * SKIRT.slack) continue;
        const [dx, dy, dz] = [x - (s.vx / v) * past, y - (s.vy / v) * past, z - (s.vz / v) * past];
        const miss = Math.hypot(dx, dy, dz);
        if (miss > SKIRT.reach) continue;
        this.skirted.add(s.id);
        const hot = burning(s.source, s.spec.look);
        if (!this.once(`skirt${hot}${e.slot}`, SKIRT.gap)) break;
        const side = -Math.sin(Math.atan2(dx, dz) - e.heading) * Math.min(1, miss / 4);
        this.bank.play(
          this.ctx!,
          hot ? "sear" : "whizz",
          this.bus({ pan: ears.length > 1 ? e.bias : side * 0.9, far: 0, vol: 1 }, this.own, 0.4),
          { gain: 1 - (miss / SKIRT.reach) * (1 - SKIRT.least) },
        );
        break;
      }
    }
    if (this.skirted.size > SKIRT.keep)
      this.skirted = new Set([...this.skirted].slice(-SKIRT.keep / 2));
  }

  private alarms(w: World, ears: Ear[], threats: Threat[][]): void {
    const c = this.ctx!;
    const tune = this.tune(w);
    for (const [i, list] of threats.entries()) {
      const ear = ears[i]!;
      const me = bySlot(w, ear.slot)!;
      const siren = (this.sirens[i] ??= new Siren());
      for (const { threat, now } of siren.watch(isReacting(me) ? [] : list, c.currentTime)) {
        const { x, z } = threat;
        const { name, gain, again } = ALARM[threat.kind];
        const bearing = Math.atan2(x - me.x, z - me.z) - ear.heading;
        const behind = Math.cos(bearing) < -0.2;
        const at = {
          pan: ears.length > 1 ? ear.bias : -Math.sin(bearing) * 0.9,
          far: behind ? 0.3 : 0,
          vol: 1,
        };
        const cue = {
          tune,
          gain: gain * (now ? RAISE.now : RAISE.far),
          rate: (behind ? FOURTH_DOWN : 1) * (now ? THIRD_UP : 1),
        };
        this.bank.play(c, name, this.bus(at, this.ui, 0), cue);
        if (!now) continue;
        this.music.dip(0.8, 0.2);
        if (this.once("again", APART) && again)
          this.bank.play(c, name, this.bus(at, this.ui, 0), { ...cue, at: again });
      }
    }
  }

  private wind(f: Fighter, bias: number, tune: number): void {
    const c = this.ctx!;
    const { charge, actions } = spec(f);
    const kinds = [
      ["shot", charge.shot, f.input.shotHold],
      ["melee", actions.chargeMelee ? charge.melee : 0, f.input.meleeHold],
    ] as const;
    for (const [pick, [kind, need, hold]] of kinds.entries()) {
      const key = `${kind}${f.slot}`;
      const v = this.winding.get(key);
      const was = this.held.get(key) ?? hold;
      this.held.set(key, hold);
      const due = need - LATCH.frames;
      if (due > 0 && was < due && hold >= due && hold < need && this.once(`wind${key}`, 0.2)) {
        const next = this.bank.play(
          c,
          "charge",
          this.bus({ pan: bias, far: 0, vol: 1 }, this.own, 0),
          { gain: 0.9, pick, tune, at: LATCH.frames / 60 - LATCH.clicks / tune },
        );
        if (next) this.winding.set(key, next);
      } else if (v && hold < was) {
        if (v.ends > c.currentTime + 0.35) this.bank.end(v, c, 0.03);
        this.winding.delete(key);
      }
    }
  }

  private clock(w: World, ears: Ear[], silent: boolean): void {
    const c = this.ctx!;
    const tune = this.tune(w);
    const ring = (name: SoundName, to: AudioNode | Lane, cue: Cue): void => {
      if (!silent) this.bank.play(c, name, to, TUNED.has(name) ? { ...cue, tune } : cue);
    };
    for (const e of ears) {
      const f = bySlot(w, e.slot)!;
      const pan = ears.length > 1 ? e.bias * 0.8 : 0;
      this.wind(f, pan, tune);
      const at = RUNGS.find((k) => f.ex >= k) ?? 0;
      const rung = this.rung.get(e.slot) ?? at;
      const twice = at > 0 && !f.burstLeft && f.hp > 0 && f.hp <= f.hpMax * PERIL;
      if ((at > rung && !f.burstLeft) || (twice && !this.imperiled.has(e.slot)))
        this.toll.set(e.slot, { full: at === 100, twice, since: c.currentTime });
      this.rung.set(e.slot, at > rung || f.ex < rung - 4 ? at : rung);
      if (twice) this.imperiled.add(e.slot);
      else this.imperiled.delete(e.slot);
      const due = this.toll.get(e.slot);
      if (due && (f.burstLeft || f.hp <= 0)) this.toll.delete(e.slot);
      else if (
        due &&
        (c.currentTime - this.struck > TOLL.lull || c.currentTime - due.since > TOLL.most)
      ) {
        this.toll.delete(e.slot);
        if (!silent) this.makeWay(TOLL.yield, TOLL.hold);
        for (const at of due.twice ? [0, TOLL.twice] : [0])
          ring("gauge", this.ui, { pick: due.full ? 1 : 0, gain: due.full ? 1.1 : 0.95, at });
      }
      if (f.boost > REFUEL || f.hp <= 0) this.dry.delete(e.slot);
      else if (f.boost <= 0 && !this.dry.has(e.slot)) {
        this.dry.add(e.slot);
        if (!silent) ring("spent", this.bus({ pan, far: 0, vol: 1 }, this.own, 0.4), { gain: 0.9 });
      }
      if (rouseIn(f) > 0) this.roused.delete(e.slot);
      else if (!this.roused.has(e.slot)) {
        this.roused.add(e.slot);
        if (!silent) ring("rouse", this.bus({ pan, far: 0, vol: 1 }, this.own, 0.4), { gain: 1.2 });
      }
    }
    const left = Math.ceil(w.timeLeft / 60);
    if (left < this.bell && !w.over) {
      if (left === 30) ring("time", this.ui, { pick: 0 });
      else if (left <= 5 && left > 0) ring("count", this.ui, { pick: 0, gain: 0.7 });
    }
    if (left < this.bell || left > this.bell + 2) this.bell = left;
  }

  private pressure(w: World, ears: Ear[]): number {
    const me = bySlot(w, ears[0]!.slot)!;
    if (w.over) return 0;
    const poor = Math.min(...w.gauge) < 2500 ? 0.5 : 0;
    const hurt = me.hp < me.hpMax * PERIL ? 0.25 : 0;
    const lit = w.fighters.some((f) => f.burstLeft > 0) ? 0.6 : 0;
    const late = w.timeLeft < 60 * 45 ? 0.35 : 0;
    return Math.min(1, poor + hurt + lit + late);
  }

  blip(kind: Blip): void {
    if (!this.ctx) return;
    const c = this.ctx;
    void this.desk.opened.then(() =>
      this.desk.play(
        c,
        BLIPS[kind],
        this.ui,
        kind === "count" || kind === "done" ? { pick: 0 } : kind === "last" ? { pick: 1 } : {},
      ),
    );
  }

  quiet(): void {
    const c = this.ctx;
    if (!c) return;
    for (const j of this.jets.values())
      for (const v of [j.voice, j.ship]) if (v) this.bank.end(v, c, 0.05);
    for (const v of this.fires.values()) this.bank.end(v.voice, c, 0.05);
    for (const { voices } of this.lasers.values())
      for (const v of voices) this.bank.end(v, c, 0.05);
    if (this.air) this.bank.end(this.air, c, 0.3);
    this.music.hush();
    this.air = null;
    this.berth = -1;
    this.jets.clear();
    this.fires.clear();
    this.lasers.clear();
    for (const v of this.winding.values()) if (v.ends > c.currentTime) this.bank.end(v, c, 0.03);
    this.rung.clear();
    this.toll.clear();
    this.imperiled.clear();
    this.skirted.clear();
    this.dry.clear();
    this.roused.clear();
    this.boards.clear();
    this.seams.clear();
    this.ails.clear();
    this.wound = [];
    this.held.clear();
    this.strides.clear();
    this.winding.clear();
    this.bell = Infinity;
    this.away = false;
  }
}
