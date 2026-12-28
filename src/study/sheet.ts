import { Ledger, rerun, type Cause, type Log, type Wound } from "#/records/index.ts";
import { unpackWords } from "#/replay/index.ts";
import {
  BTN,
  NEUTRAL,
  NOTHING,
  SPENT,
  ST,
  alive,
  bySlot,
  chargesOf,
  cloneWorld,
  createInput,
  hashWorld,
  isReacting,
  lever,
  lockOn,
  lockState,
  meleeOf,
  packPad,
  readInput,
  spec,
  stepWorld,
  type Fighter,
  type InputState,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import { CMD, MACHINES, SYSTEM, actionsOf, type MachineSpec } from "#/tuning/index.ts";
import { bend, type Edit } from "./bend.ts";

type Who = "me" | "man" | "cpu";
export type Way = "dash" | "step" | "morph" | "hop" | "low" | "jump" | "let" | "aim" | "lunge";

export type Trip = Pick<Leg, "far" | "up">;

export interface Leg {
  way: Way;
  from: Way | "";
  to: string;
  at: number;
  v: number;
  kick: number;
  same: boolean;
  n: number;
  far: number;
  rise: number;
  up: number;
  down: number;
  v15: number;
  v30: number;
  lean: number;
  cut: boolean;
  tried: Trip[];
}

interface Land {
  at: number;
  lag: number;
  left: number;
  air: number;
  ops: number;
  eyes: number;
  held: boolean;
  idle: number;
}

interface Fell {
  at: number;
  n: number;
  hard: boolean;
  to: string;
}

export interface Use {
  id: string;
  at: number;
  red: boolean;
  far: number;
  after: string;
  hits: number;
  dmg: number;
  near: number;
  end: "hit" | "guard" | "cut" | "dodge" | "green" | "miss" | "off";
  stage: number;
  slip: boolean;
  to: string;
}

export interface Chain {
  at: number;
  by: number;
  on: number;
  cause: Cause;
  blind: boolean;
  dmg: number;
  hits: number;
  n: number;
  path: string[];
  out: string;
}

export interface Seat {
  slot: number;
  machine: string;
  who: Who;
  level: number;
  frames: number;
  time: Record<string, number>;
  air: { n: number; fast: number; sum: number };
  range: number[];
  red: number;
  turns: number;
  press: number;
  legs: Leg[];
  lands: Land[];
  fells: Fell[];
  uses: Use[];
  asks: Record<string, { n: number; lost: number; empty: number; wait: number }>;
  full: Record<string, number>;
  bare: Record<string, number>;
  clicks: number;
  ex: { ready: number; used: number; tried: number; missed: number };
  dealt: number;
  kills: number;
  deaths: number;
}

export interface Beat {
  at: number;
  kind: "do" | "lost" | "empty" | "hurt" | "hit";
  id: string;
  v: number;
}

export interface Sheet {
  at: number;
  rev: number;
  mode: string;
  stage: number;
  frames: number;
  ok: boolean;
  over: boolean;
  won: boolean | null;
  late: number;
  refresh: number;
  pad: boolean;
  seats: Seat[];
  chains: Chain[];
  scenes: { at: number; slot: number; beats: Beat[] }[];
}

const NAMES = Object.fromEntries(Object.entries(ST).map(([k, v]) => [v, k])) as Record<
  number,
  string
>;
const ORDERS = Object.fromEntries(Object.entries(CMD).map(([k, v]) => [v, k])) as Record<
  number,
  string
>;
const RISEN: ReadonlySet<string> = new Set<Way>(["hop", "low", "jump"]);
const FAST = 0.8;
const READY = 50;
const TOGETHER = 8;
const FACE = BTN.shot | BTN.melee | BTN.jump;
const ONWARD = Math.cos(Math.PI / 6);
const BIN = 25;
const BEFORE = 180;
const AFTER = 60;

const pace = (f: Fighter): number => Math.hypot(f.vx, f.vz);
const cruiseOf = (f: Fighter): number => {
  const m: Pick<MachineSpec, "modes"> & { legs?: { cruise: number }; cruise?: number } = spec(f);
  return m.modes[f.mode]!.legs?.cruise ?? m.legs?.cruise ?? m.cruise!;
};
const untechable = (f: Fighter & { hard?: number }): boolean => {
  if (f.hard !== undefined) return f.hard > 0;
  const kind = f.reaction && SYSTEM.react.kinds[f.reaction];
  return kind !== "" && kind.state === "knock" && kind.ukemi === undefined;
};
const sourceOf = (e: SimEvent): string => e.s.split("|")[0]!;
const doing = (f: Fighter): string => meleeOf(f)?.id ?? f.action?.id ?? "";
const apart = (a: Fighter, b: Fighter | undefined): number =>
  b ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : Number.NaN;

function wayOf(f: Fighter, now: Way | ""): Way | "" {
  switch (f.state) {
    case ST.dash:
      return "dash";
    case ST.step:
      return "step";
    case ST.morph:
      return "morph";
    case ST.act:
      return f.meleeKey || f.action?.glide || f.action?.dive ? "lunge" : "aim";
    case ST.rise:
      return f.hop === 2 ? "low" : f.hop ? "hop" : "jump";
    case ST.fall:
      return RISEN.has(now) || !now ? now : "let";
    case ST.dashEnd:
    case ST.stepEnd:
    case ST.slide:
      return "let";
    default:
      return "";
  }
}

interface Start {
  at: number;
  world: World | null;
}

interface Live extends Leg {
  x: number;
  y: number;
  z: number;
  sum: number;
  start: Start;
  root: Start;
}

interface Ask {
  key: string;
  at: number;
}

class Eye {
  private readonly tries: ((leg: Live, seat: Seat) => Trip[]) | null;
  readonly seat: Seat;
  readonly beats: Beat[] = [];
  readonly last = new Map<string, Use>();
  private readonly shadow: InputState = createInput();
  private readonly asked = new Map<string, "done" | "lost" | "empty">();
  private was: {
    st: number;
    what: string;
    x: number;
    y: number;
    z: number;
    v: number;
    vx: number;
    vz: number;
    dry: boolean;
    hurt: boolean;
    hits: number;
    stage: number;
    burstReady: boolean;
  };
  private leg: Live | null = null;
  private blow: Use | null = null;
  private fell: Fell | null = null;
  private asks: Ask[] = [];
  private left = 0;
  private ops = 0;
  private woke = 0;

  constructor(
    f: Fighter,
    who: Who,
    level: number,
    tries: ((leg: Live, seat: Seat) => Trip[]) | null,
  ) {
    this.tries = tries;
    this.seat = {
      slot: f.slot,
      machine: MACHINES[f.machine]!.id,
      who,
      level,
      frames: 0,
      time: {},
      air: { n: 0, fast: 0, sum: 0 },
      range: [],
      red: 0,
      turns: 0,
      press: 0,
      legs: [],
      lands: [],
      fells: [],
      uses: [],
      asks: {},
      full: {},
      bare: {},
      clicks: 0,
      ex: { ready: 0, used: 0, tried: 0, missed: 0 },
      dealt: 0,
      kills: 0,
      deaths: 0,
    };
    this.was = this.look(f);
  }

  private look(f: Fighter): Eye["was"] {
    return {
      st: f.state,
      what: doing(f),
      x: f.x,
      y: f.y,
      z: f.z,
      v: pace(f),
      vx: f.vx,
      vz: f.vz,
      dry: f.boost <= 0,
      hurt: isReacting(f),
      hits: f.hitsLanded,
      stage: f.meleeStage,
      burstReady: f.burstLeft > 0 ? !f.superUsed : f.ex >= READY,
    };
  }

  placed(f: Fighter, t: number): void {
    this.settle("end");
    this.was = this.look(f);
    this.blow = this.fell = null;
    this.asks = [];
    this.left = t;
    this.ops = 0;
    this.woke = 0;
  }

  see(w: World, f: Fighter, t: number, before: World | null): void {
    const { seat, was } = this;
    const own = w.events.filter((e) => e.a === f.slot);
    seat.time[NAMES[f.state]!] = (seat.time[NAMES[f.state]!] ?? 0) + 1;
    if (f.state !== was.st || doing(f) !== was.what)
      this.beats.push({ at: t, kind: "do", id: doing(f) || NAMES[f.state]!, v: pace(f) });
    for (const e of w.events)
      if (e.t === "hit" && (e.a === f.slot || e.b === f.slot))
        this.beats.push({ at: t, kind: e.a === f.slot ? "hurt" : "hit", id: sourceOf(e), v: e.v });
    this.travel(w, f, t, own, before);
    this.command(f, t, own);
    this.rouse(f, t);
    this.rally(f, own);
    this.strike(w, f, t, own);
    this.tumble(f, t);
    if (alive(f)) this.gaze(w, f);
    seat.turns += own.filter((e) => e.t === "search").length;
    seat.clicks += own.filter((e) => e.t === "empty").length;
    this.was = this.look(f);
  }

  private travel(
    w: World,
    f: Fighter,
    t: number,
    own: readonly SimEvent[],
    before: World | null,
  ): void {
    const { seat, was } = this;
    const { leg } = this;
    const way = wayOf(f, leg?.way ?? "");
    const fresh =
      own.some((e) => e.t === "dash" || e.t === "step") ||
      (f.state === ST.rise && was.st !== ST.rise) ||
      (f.state === ST.act && doing(f) !== was.what);
    if (leg && !fresh && (leg.way === way || (RISEN.has(leg.way) && RISEN.has(way))))
      leg.way = way as Way;
    else {
      this.settle(way || (isReacting(f) ? "hurt" : NAMES[f.state]!));
      if (way) {
        const start = { at: t, world: before };
        const [from, root] = !leg
          ? ["" as const, start]
          : leg.way === "let"
            ? [leg.from, leg.root]
            : [leg.way, leg.start];
        this.leg = {
          way,
          from,
          to: "",
          at: t,
          v: was.v,
          kick: 0,
          same: false,
          n: 0,
          far: 0,
          rise: 0,
          up: 0,
          down: 0,
          v15: Number.NaN,
          v30: Number.NaN,
          lean: 0,
          cut: false,
          tried: [],
          x: was.x,
          y: was.y,
          z: was.z,
          sum: 0,
          start,
          root,
        };
      }
      if (way === "dash" || way === "step") this.ops++;
    }
    const now = this.leg;
    if (now) {
      const v = pace(f);
      const [lx, lz] = lever(w, f);
      now.n++;
      if (now.n === 1) {
        now.kick = v - was.v;
        now.same = f.vx * was.vx + f.vz * was.vz > v * was.v * ONWARD;
      }
      now.far = Math.hypot(f.x - now.x, f.z - now.z);
      if (f.state === ST.rise) now.rise++;
      now.up = Math.max(now.up, f.y - now.y);
      now.down = now.up + now.y - f.y;
      if (v > 0.01) now.sum += (f.vx * lx + f.vz * lz) / v;
      if (now.n === 15) now.v15 = v;
      if (now.n === 30) now.v30 = v;
      now.cut ||= own.some((e) => e.t === "cut");
      if (!f.grounded) {
        const share = v / cruiseOf(f);
        seat.air.sum += share;
        seat.air.n++;
        if (share >= FAST) seat.air.fast++;
      }
    }
    if (f.grounded && f.state !== ST.land) this.left = t;
    for (const e of own) {
      if (e.t !== "land") continue;
      const eyes = w.fighters.filter(
        (o) => o.team !== f.team && alive(o) && o.target === f.slot && lockOn(w, o, f).red,
      ).length;
      seat.lands.push({
        at: t,
        lag: f.stateLength,
        left: f.boost / SYSTEM.boostMax,
        air: t - this.left,
        ops: this.ops,
        eyes,
        held: false,
        idle: Number.NaN,
      });
      this.ops = 0;
    }
  }

  settle(to: string): void {
    const { leg } = this;
    this.leg = null;
    if (!leg) return;
    const { x: _x, y: _y, z: _z, sum, start: _start, root: _root, ...rest } = leg;
    this.seat.legs.push({
      ...rest,
      to,
      lean: sum / leg.n,
      tried: this.tries?.(leg, this.seat) ?? [],
    });
  }

  private command(f: Fighter, t: number, own: readonly SimEvent[]): void {
    const { shadow, was } = this;
    const i = f.input;
    const m = MACHINES[f.machine]!;
    const moved = shadow.x !== i.x || shadow.y !== i.y || shadow.btn !== i.btn;
    if (moved) this.seat.press++;
    readInput(shadow, packPad({ x: i.x as 0, y: i.y as 0, btn: i.btn }), {
      charges: chargesOf(m),
      morphs: m.morph !== undefined,
      burstReady: was.burstReady,
      frozen: was.st === ST.guard || was.st === ST.guardHit,
      pinned: false,
      stopped: false,
      halted: false,
      hurt: false,
      lifting: false,
    });
    const paired = shadow.next.cmd;
    shadow.next = NOTHING;
    if (f.state !== was.st || doing(f) !== was.what) this.flush();
    if (shadow.askAge === 0 && !was.hurt && was.st !== ST.dead && was.st !== ST.enter) {
      const queued = paired ? CMD.none : i.next.cmd;
      const cmd = ORDERS[queued || shadow.ask.cmd]!;
      const dry = was.dry && (cmd === "dash" || cmd === "step" || cmd === "jump");
      const ask = { key: `${dry ? "dry" : was.what || NAMES[was.st]!}>${cmd}`, at: t };
      this.asks = queued ? [...this.asks.slice(0, 1), ask] : [ask];
    }
    if (this.asks.length > 1 && !i.next.cmd) this.close("lost", t);
    if (i.ask.cmd !== CMD.none) return;
    this.close(
      own.some((e) => e.t === "empty") ? "empty" : i.askAge === SPENT ? "done" : "lost",
      t,
    );
  }

  private close(out: "done" | "lost" | "empty", t: number): void {
    const ask = this.asks.shift();
    if (!ask) return;
    if (this.asked.get(ask.key) !== "done") this.asked.set(ask.key, out);
    if (out === "done") this.row(ask.key).wait += t - ask.at;
    else this.beats.push({ at: t, kind: out, id: ask.key, v: 0 });
  }

  private rouse(f: Fighter, t: number): void {
    const { was, shadow } = this;
    const land = this.seat.lands.at(-1);
    if (f.state === ST.land && land) {
      land.held ||= shadow.askAge === 0;
      return;
    }
    if (was.st === ST.land) this.woke = t;
    if (!this.woke || !land) return;
    const up = f.state !== ST.ground || doing(f) !== "";
    if (up && !isReacting(f) && f.state !== ST.dead) land.idle = t - this.woke;
    if (up) this.woke = 0;
  }

  private rally(f: Fighter, own: readonly SimEvent[]): void {
    const {
      shadow,
      seat: { ex },
    } = this;
    if (own.some((e) => e.t === "burst")) ex.used++;
    if (f.ex < READY || f.burstLeft > 0) return;
    ex.ready++;
    if (
      (shadow.btn & FACE) !== FACE ||
      (shadow.prevBtn & FACE) === FACE ||
      Math.max(shadow.shotAge, shadow.meleeAge, shadow.jumpAge) > TOGETHER
    )
      return;
    ex.tried++;
    if (shadow.ask.cmd !== CMD.burst) ex.missed++;
  }

  private row(key: string): Seat["asks"][string] {
    return (this.seat.asks[key] ??= { n: 0, lost: 0, empty: 0, wait: 0 });
  }

  flush(): void {
    for (const [key, out] of this.asked) {
      const row = this.row(key);
      row.n++;
      if (out !== "done") row[out]++;
    }
    this.asked.clear();
  }

  private strike(w: World, f: Fighter, t: number, own: readonly SimEvent[]): void {
    const { seat, was } = this;
    if (this.blow && doing(f) !== this.blow.id) {
      const { blow } = this;
      blow.stage = was.stage;
      blow.to =
        f.state === ST.act
          ? doing(f)
          : isReacting(f)
            ? "hurt"
            : f.state === ST.dash || f.state === ST.step || f.state === ST.rise
              ? NAMES[f.state]!
              : "";
      blow.slip = blow.to === "" && was.stage > 0 && was.hits === 0;
      this.blow = null;
    }
    for (const e of own) {
      const shot = e.t === "shoot" ? this.last.get(sourceOf(e)) : undefined;
      if (shot?.end === "off") shot.end = shot.red ? "miss" : "green";
      if (e.t !== "charge" && e.t !== "super") continue;
      const lock = lockState(w, f);
      const use: Use = {
        id: e.s,
        at: t,
        red: f.redLock > 0,
        far: apart(f, lock.target),
        after: was.what || NAMES[was.st]!,
        hits: 0,
        dmg: 0,
        near: Number.NaN,
        end: f.action?.spawns?.length ? "off" : f.redLock ? "miss" : "green",
        stage: 0,
        slip: false,
        to: "",
      };
      seat.uses.push(use);
      this.last.set(e.s, use);
      if (f.meleeKey) this.blow = use;
    }
  }

  private tumble(f: Fighter, t: number): void {
    const { fell } = this;
    if (fell && f.state !== ST.knock) {
      fell.n = t - fell.at;
      fell.to = NAMES[f.state]!;
      this.fell = null;
    }
    if (f.state !== ST.knock) return;
    if (!this.fell) this.seat.fells.push((this.fell = { at: t, n: 0, hard: false, to: "" }));
    this.fell.hard ||= untechable(f) || f.yellowLock > 0;
  }

  private gaze(w: World, f: Fighter): void {
    const { seat } = this;
    seat.frames++;
    const { target, dist, red } = lockState(w, f);
    if (target && alive(target)) {
      const k = Math.min(15, Math.floor(dist / BIN));
      while (seat.range.length <= k) seat.range.push(0);
      seat.range[k]!++;
      if (red) seat.red++;
    }
    actionsOf(spec(f)).forEach((a, k) => {
      if (!a?.ammo) return;
      const tally = f.ammo[k]! >= a.ammo.max ? seat.full : f.ammo[k]! < 1 ? seat.bare : null;
      if (tally) tally[a.id] = (tally[a.id] ?? 0) + 1;
    });
  }
}

interface Flight {
  use: Use;
  target: number;
  near: number;
  track: number;
  cut: boolean;
  x: number;
  y: number;
  z: number;
}

class Range {
  private readonly eyes: ReadonlyMap<number, Eye>;
  private readonly shots = new Map<number, Flight>();

  constructor(eyes: ReadonlyMap<number, Eye>) {
    this.eyes = eyes;
  }

  see(w: World): void {
    const { shots, eyes } = this;
    const cut = new Set(w.events.flatMap((e) => (e.t === "cut" ? [e.a] : [])));
    for (const e of w.events) {
      if (e.t !== "hit" && e.t !== "guard" && e.t !== "deflect") continue;
      const id = e.t === "hit" ? sourceOf(e) : "";
      const near = [...shots.values()]
        .filter(
          (q) => eyes.get(e.b)?.last.get(q.use.id) && q.target === e.a && (!id || q.use.id === id),
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - e.x, a.y - e.y, a.z - e.z) -
            Math.hypot(b.x - e.x, b.y - e.y, b.z - e.z),
        )[0];
      const use = near?.use ?? (id ? eyes.get(e.b)?.last.get(id) : undefined);
      if (!use) continue;
      if (e.t !== "hit") {
        if (!use.hits) use.end = "guard";
        continue;
      }
      use.hits++;
      use.dmg += e.v;
      use.end = "hit";
    }
    const now = new Set<number>();
    for (const s of w.shots) {
      const use = eyes.get(s.owner)?.last.get(s.source);
      if (!use) continue;
      now.add(s.id);
      const q = shots.get(s.id) ?? {
        use,
        target: s.target,
        near: Number.POSITIVE_INFINITY,
        track: s.tracking,
        cut: !s.tracking && s.spec.home > 0,
        x: s.x,
        y: s.y,
        z: s.z,
      };
      shots.set(s.id, q);
      const v = bySlot(w, s.target);
      if (v)
        q.near = Math.min(q.near, Math.hypot(v.x - s.x, v.y + SYSTEM.body.center - s.y, v.z - s.z));
      q.cut ||= q.track === 1 && s.tracking === 0 && cut.has(s.target);
      Object.assign(q, { track: s.tracking, x: s.x, y: s.y, z: s.z });
    }
    for (const [id, q] of shots)
      if (!now.has(id)) {
        shots.delete(id);
        const { use } = q;
        if (use.end === "hit" || use.end === "guard" || q.target < 0) continue;
        use.near = Math.min(Number.isNaN(use.near) ? q.near : use.near, q.near);
        if (use.end !== "cut" && use.red) use.end = q.cut ? "cut" : "dodge";
      }
  }
}

class Chains {
  readonly list: Chain[] = [];
  private readonly ledger = new Ledger();
  private readonly open = new Map<number, { chain: Chain; wound: Wound }>();

  before(w: World): void {
    this.ledger.before(w);
  }

  see(w: World, t: number): void {
    const { ledger, open, list } = this;
    const had = ledger.wounds.length;
    ledger.after(w);
    for (const wound of ledger.wounds.slice(had)) {
      const chain: Chain = {
        at: t,
        by: wound.by,
        on: wound.slot,
        cause: wound.cause,
        blind: wound.blind,
        dmg: 0,
        hits: 0,
        n: 0,
        path: [],
        out: "",
      };
      open.set(wound.slot, { chain, wound });
      list.push(chain);
    }
    for (const e of w.events) {
      const q = open.get(e.a);
      if (!q) continue;
      const { chain, wound } = q;
      if (e.t === "hit") {
        Object.assign(chain, { dmg: wound.damage, hits: wound.hits, n: t - chain.at });
        const id = sourceOf(e);
        if (chain.path.at(-1) !== id) chain.path.push(id);
      } else if (e.t === "forced" || e.t === "ukemi" || e.t === "kill") chain.out = e.t;
    }
  }
}

export function study(log: Log, trials: readonly (readonly Edit[])[] = []): Sheet {
  const own = log.own ?? [log.seat];
  const training = log.mode === "training" || log.mode === "drill";
  const tracks = unpackWords(log.words, log.frames);
  const marks = log.marks ?? [];
  const resets = new Set((log.turns ?? []).flatMap((q) => (q.reset ? [q.at + 1] : [])));
  let eyes = new Map<number, Eye>();
  let range = new Range(eyes);
  const chains = new Chains();
  let end: World | undefined;
  let before: World | null = null;
  let t = 0;
  const tried = ({ root: { world, at: from }, at, n }: Live, { slot, machine }: Seat): Trip[] =>
    trials.map((edits) => {
      const undo = world && bend(edits, machine);
      if (!undo) return { far: Number.NaN, up: Number.NaN };
      const w = cloneWorld(world);
      const f = bySlot(w, slot)!;
      let [x, y, z, up] = [f.x, f.y, f.z, 0];
      for (let i = from; i < at + n; i++) {
        if (i === at) [x, y, z] = [f.x, f.y, f.z];
        stepWorld(
          w,
          tracks.map((q) => q[i - 1] ?? NEUTRAL),
        );
        if (i >= at) up = Math.max(up, f.y - y);
      }
      undo();
      return { far: Math.hypot(f.x - x, f.z - z), up };
    });
  for (const w of rerun(log)) {
    if (!t++) {
      eyes = new Map(
        w.fighters
          .filter((f) => !training || own.includes(f.slot))
          .map((f) => {
            const mine = own.includes(f.slot);
            const who = mine ? "me" : log.online?.people[f.slot] ? "man" : "cpu";
            return [
              f.slot,
              new Eye(f, who, log.levels?.[f.slot] ?? -1, mine && trials.length ? tried : null),
            ];
          }),
      );
      range = new Range(eyes);
    } else chains.see(w, t);
    if (resets.has(t)) for (const f of w.fighters) eyes.get(f.slot)?.placed(f, t);
    else if (!w.over) {
      for (const f of w.fighters) eyes.get(f.slot)?.see(w, f, t, before);
      range.see(w);
    }
    chains.before(w);
    if (trials.length) before = cloneWorld(w);
    end = w;
  }
  const seats = [...eyes.values()].map((e) => {
    e.settle("end");
    e.flush();
    const f = bySlot(end!, e.seat.slot)!;
    return Object.assign(e.seat, { dealt: f.dealt, kills: f.kills, deaths: f.deaths });
  });
  return {
    at: log.at,
    rev: log.rev,
    mode: log.mode ?? "",
    stage: log.setup.stage,
    frames: t,
    ok: hashWorld(end!) === log.hash,
    over: log.over ?? true,
    won: end!.winner < 0 || end!.winner > 1 || !own.length ? null : end!.winner === own[0]! >> 1,
    late: log.late ?? 0,
    refresh: log.refresh ?? Number.NaN,
    pad: log.pad ?? false,
    seats,
    chains: chains.list,
    scenes: marks.flatMap((at) =>
      own.flatMap((slot) => {
        const beats = eyes.get(slot)?.beats.filter((b) => b.at > at - BEFORE && b.at <= at + AFTER);
        return beats ? [{ at, slot, beats }] : [];
      }),
    ),
  };
}
