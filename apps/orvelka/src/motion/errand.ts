import {
  DUTY,
  ST,
  bySlot,
  createFighter,
  groundAt,
  muzzle,
  segmentHit,
  type Assist,
  type Fighter,
  type SimEvent,
  type World,
} from "#/sim/index.ts";
import {
  CARDS,
  SYSTEM,
  isMelee,
  type ActionDef,
  type AssistSpec,
  type MeleeDef,
} from "#/tuning/index.ts";
import { actOf } from "./action-poses.ts";
import { ease } from "./keyframes.ts";

interface Spot {
  x: number;
  y: number;
  z: number;
}
type Way = readonly [aside: number, up: number, ahead: number];

const COME = SYSTEM.assist.come;
const HEART = 9;
const STANDS = { low: 1.5, rise: 1.5, apart: 0.5 };
const ENTRY = { slide: 28, ebb: 2.2, high: 8, sink: 12, flight: 11, stretched: 8, blur: 5 };
const READY = COME - ENTRY.flight;
const INBOUND: readonly Way[] = [
  [24, 0, -26],
  [36, 0, -4],
  [-24, 0, -26],
  [6, 30, -12],
];
const CROUCH = 4;
const SHOVE = { far: 1.2, frames: 5, back: 8 };
const SLACKEN = 0.8;
const EXIT = { frames: 42, fade: 26, rise: 2.5, away: 3.8, sight: 60 };
const OUTBOUND: readonly Way[] = [
  [0.95, 0.65, -0.3],
  [-0.95, 0.65, -0.3],
  [0.1, 1, -0.2],
];
const WRECK = { frames: 34, fade: 18, blast: 5, back: 1, up: 1.1, fall: 0.07 };

function known<K extends object, V>(make: (key: K) => V): (key: K) => V {
  const made = new WeakMap<K, V>();
  return (key) => {
    const value = made.get(key) ?? make(key);
    made.set(key, value);
    return value;
  };
}

const actionOf = (id: string): ActionDef => CARDS.get(id)!.def as ActionDef;

const aiming = known((spec: AssistSpec): ActionDef => {
  const spawns = spec.spawns!.map((s) => ({ ...s, at: s.at + READY }));
  return {
    ...actionOf(spec.draw ?? spec.act),
    move: "stop",
    slip: "skid",
    start: spawns[0]!.at,
    total: READY + (spec.opens ?? spec.stay) + 20,
    spawns,
  };
});

const warding = known((spec: AssistSpec): ActionDef => {
  const def = actionOf(spec.act);
  const barrier = def.barrier && { ...def.barrier, to: READY + spec.stay };
  return { ...def, total: READY + spec.stay + 20, ...(barrier ? { barrier } : {}) };
});

const turned = ([aside, up, ahead]: Way, yaw: number, side: number): Spot => {
  const [x, y, z] = muzzle({ x: 0, y: 0, z: 0, yaw }, [aside * side, up, ahead]);
  return { x, y, z };
};

const open = (w: World, { x, y, z }: Spot, way: Spot): boolean =>
  segmentHit(w.stage, x + way.x, y + HEART + way.y, z + way.z, x, y + HEART, z, true) < 0;

function shoved(q: Assist): number {
  const { spawns, draw, act } = q.spec;
  if (!spawns || q.phase === DUTY.blow) return 0;
  const { kick = 1 } = actOf(draw ?? act, "shot");
  const fired =
    q.phase === DUTY.open
      ? spawns.reduce((n, s) => n + ease((q.motionFrame - s.at) / SHOVE.frames), 0)
      : spawns.length * (1 - ease(q.motionFrame / SHOVE.back));
  return (SHOVE.far * kick * fired) / Math.sqrt(spawns.length);
}

export class Errand {
  readonly body: Fighter;
  readonly owner: number;
  readonly unit: number;
  id = -1;
  told: SimEvent[] = [];
  private q: Assist | null = null;
  private from: Spot = { x: 0, y: 0, z: 0 };
  private way: Spot = { x: 0, y: 0, z: 0 };
  private drift: Spot = { x: 0, y: 0, z: 0 };
  private side = 1;
  private left = 0;
  private stuck = 0;
  private ran = 0;
  private struck = false;

  constructor(slot: number, owner: Fighter, unit: number, w: World) {
    this.owner = owner.slot;
    this.unit = unit;
    this.body = createFighter(owner.slot, { machine: unit, burst: 0 }, w.stage);
    Object.assign(this.body, { slot, team: owner.team, state: ST.dead });
  }

  get on(): boolean {
    return this.id >= 0;
  }

  get spare(): number {
    return this.on ? this.left : Infinity;
  }

  get faded(): number {
    const { left, q } = this;
    if (!left) return q?.state === "come" ? Math.max(0, 1 - q.stateFrame / ENTRY.blur) : 0;
    const { frames, fade } = q?.gone === "broken" ? WRECK : EXIT;
    return ease((left - fade) / (frames - fade));
  }

  take(w: World, q: Assist): void {
    this.release();
    this.id = q.id;
    this.side = Math.sign(q.spec.from[0]) * q.side || q.side;
    const ways = INBOUND.map((way) => turned(way, q.yaw, this.side));
    this.from = ways.find((way) => open(w, q, way)) ?? ways.at(-1)!;
    Object.assign(this.body, this.spot(w, q, q.stateFrame - 1), { grounded: 0 });
    this.serve(w, q);
  }

  release(): void {
    Object.assign(this, { id: -1, q: null, told: [], left: 0, stuck: 0, struck: false });
    this.drift = { x: 0, y: 0, z: 0 };
    this.body.state = ST.dead;
  }

  tick(w: World): void {
    this.told = [];
    this.struck = false;
    if (!this.on) return;
    const q = w.assists.find((a) => a.id === this.id);
    if (q && q.state !== "go") this.serve(w, q);
    else if (q || this.left) this.depart(w, q);
    else this.release();
  }

  claims(e: SimEvent): SimEvent {
    const { q, body, left } = this;
    if (!q || left) return e;
    if (e.t === "shoot" && e.a === q.owner && e.s.startsWith(`${q.source}|`))
      return {
        ...e,
        a: body.slot,
        s: `${q.spec.draw ?? q.spec.act}|${e.s.slice(q.source.length + 1)}`,
      };
    if (e.t === "hit" && e.b === q.owner && e.s === q.source && this.struck)
      return { ...e, b: body.slot, s: q.spec.act };
    return e;
  }

  private tell(t: SimEvent["t"], v = 0): void {
    const { slot: a, x, y, z } = this.body;
    this.told.push({ t, a, b: -1, v, s: "", x, y: y + HEART, z });
  }

  private spot(w: World, q: Assist, t: number): Spot {
    const { from } = this;
    const k = Math.max(0, 1 - t / ENTRY.slide) ** ENTRY.ebb;
    const back = shoved(q);
    const x = q.x + from.x * k - Math.sin(q.yaw) * back;
    const z = q.z + from.z * k - Math.cos(q.yaw) * back;
    const up = (ENTRY.high + from.y) * Math.max(0, 1 - t / ENTRY.sink) ** 1.5;
    const over = q.y - groundAt(w.stage, q.x, q.z, q.y);
    const hangs = Math.min(over, Math.max(0, (over - STANDS.low) * STANDS.rise));
    const y = hangs === over ? q.y : groundAt(w.stage, x, z, q.y + up) + hangs;
    return { x, y: y + up, z };
  }

  private put(to: Spot): void {
    const f = this.body;
    Object.assign(f, { vx: to.x - f.x, vy: to.y - f.y, vz: to.z - f.z }, to);
  }

  private show(state: number, stateFrame: number): void {
    Object.assign(this.body, {
      state,
      stateFrame,
      moveFrame: 0,
      action: null,
      meleeKey: "",
      meleePhase: 0,
      hitsLanded: 0,
    });
  }

  private serve(w: World, q: Assist): void {
    const { body: f, drift } = this;
    const t = (q.state === "come" ? 0 : COME) + q.stateFrame;
    const foe = bySlot(w, q.target);
    this.struck = !!q.shots && !!q.spec.blow && !this.q?.shots;
    this.q = { ...q };
    f.hitstop = (q.phase === DUTY.blow && q.shots && foe?.hitstop) || 0;
    const to = this.spot(w, q, t);
    for (const c of ["x", "y", "z"] as const) {
      drift[c] = f.hitstop ? f[c] - to[c] : drift[c] * SLACKEN;
      to[c] += drift[c];
    }
    const flying = t < ENTRY.flight;
    this.put(to);
    const stood = f.grounded;
    const over = f.y - groundAt(w.stage, f.x, f.z, f.y + 1);
    f.grounded = flying || over > STANDS.apart ? 0 : 1;
    if (f.grounded && !stood && t < COME) this.tell("land");
    f.target = f.moveTarget = q.target;
    f.tracking = q.tracking;
    f.yaw = flying ? Math.atan2(f.vx, f.vz) : q.yaw;
    if (flying) this.show(ST.dash, t + ENTRY.stretched);
    else this.act(q, t - ENTRY.flight);
    if (f.hitstop) this.stuck++;
  }

  private act(q: Assist, t: number): void {
    const { body: f } = this;
    const { spec, phase, motionFrame: n } = q;
    const wait = phase === DUTY.open ? spec.opens! - n : 0;
    this.show(ST.act, t);
    if (spec.style === "guard") Object.assign(f, { action: warding(spec), moveFrame: t });
    else if (spec.style === "shoot" || wait >= CROUCH)
      Object.assign(f, { action: aiming(spec), moveFrame: t });
    else {
      const { def, key } = CARDS.get(spec.act)!;
      if (isMelee(def)) this.slash(q, def, key.split(".")[1]!, wait);
      else this.ram(q, def, wait);
    }
  }

  private slash(
    { spec, phase, motionFrame: n, shots }: Assist,
    def: MeleeDef,
    key: string,
    wait: number,
  ): void {
    const [lands, strikes, at] = [def.stages[0]!.start, spec.blow!.start, n - this.stuck];
    const struck = at < strikes ? (at * lands) / strikes : at + lands - strikes;
    Object.assign(this.body, {
      meleeKey: key,
      meleePhase: phase === DUTY.blow ? 1 : 0,
      hitsLanded: shots,
      rushPace: def.speed,
      stateFrame: wait ? 0 : n + CROUCH,
      moveFrame: phase === DUTY.blow ? struck : wait ? 0 : n,
    });
  }

  private ram({ spec, phase, motionFrame: n }: Assist, def: ActionDef, wait: number): void {
    const { body: f } = this;
    const { from } = def.glide!;
    if (wait) this.ran = from * (1 - wait / CROUCH);
    else if (phase === DUTY.run) this.ran = Math.min(from + n, def.total - spec.blow!.total);
    const at = phase === DUTY.blow ? this.ran + n - this.stuck : this.ran;
    Object.assign(f, { action: def, moveFrame: at, stateFrame: at });
    if (phase === DUTY.run && n === 1) this.push(Math.sin(f.yaw), Math.cos(f.yaw));
  }

  private push(dirX: number, dirZ: number): void {
    Object.assign(this.body, { dirX, dirZ });
    this.tell("dash");
  }

  private depart(w: World, q: Assist | undefined): void {
    const f = this.body;
    const n = ++this.left;
    if (q) this.q = { ...q };
    f.hitstop = 0;
    if (this.q!.gone === "broken") return this.wreck(w, n);
    if (n > EXIT.frames) return this.release();
    if (n === 1) {
      const ways = OUTBOUND.map((way) => turned(way, f.yaw, this.side));
      const far = ({ x, y, z }: Spot): Spot => ({
        x: x * EXIT.sight,
        y: y * EXIT.sight,
        z: z * EXIT.sight,
      });
      this.way = ways.find((way) => open(w, f, far(way))) ?? ways.at(-1)!;
      this.drift = { x: f.vx, y: 0, z: f.vz };
    }
    const { way, drift } = this;
    const away = EXIT.away * ease((n - CROUCH - 1) / 14);
    for (const c of ["x", "z"] as const) drift[c] *= SLACKEN;
    this.put({
      x: f.x + drift.x + way.x * away,
      y: f.y + EXIT.rise * ease((n - CROUCH) / 9),
      z: f.z + drift.z + way.z * away,
    });
    if (n === CROUCH) {
      if (f.grounded) this.tell("jump");
      this.push(way.x, way.z);
    }
    if (n > CROUCH) {
      f.grounded = 0;
      f.yaw = Math.atan2(way.x, way.z);
    }
    this.show(ST.rise, n - 1);
  }

  private wreck(w: World, n: number): void {
    const f = this.body;
    if (n > WRECK.frames) return this.release();
    if (n === 1) {
      this.tell("blast", WRECK.blast);
      this.way = {
        x: -Math.sin(f.yaw) * WRECK.back,
        y: WRECK.up,
        z: -Math.cos(f.yaw) * WRECK.back,
      };
    }
    const { way } = this;
    const y = f.y + way.y - WRECK.fall * n;
    this.put({
      x: f.x + way.x,
      y: Math.max(y, groundAt(w.stage, f.x, f.z, f.y)),
      z: f.z + way.z,
    });
    Object.assign(f, { grounded: 0, reaction: "knock" });
    this.show(ST.knock, n - 1);
  }
}
