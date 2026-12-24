import { type CPU, SYSTEM } from "../tuning.ts";
import { len2, len3 } from "../sim/math.ts";
import { type Fighter, type World, aimedAt } from "../sim/state.ts";
import { PLAYS, spreads, widest } from "./book.ts";
import { type Foe, type Own, type Shape, type Sight, type Threat, type View, look, volley } from "./eye.ts";

export type Skill = (typeof CPU.levels)[number];

interface Pose extends Shape {
  since: number;
}
interface Gaze {
  last: Pose;
  pose: Pose;
  coming: readonly (readonly [at: number, pose: Pose])[];
  tank: number;
}

interface Spotted {
  at: number;
  since: number;
}

const READY = { least: 2, more: 7 };
const WAVE = 24;
const UNSEEN = 2;
const NEST = 12;
const CROWD = 99;
const PLACED: ReadonlySet<string> = new Set(["mine", "drone", "wall", "fog", "pool"]);

export function lapse([fast, usual, slow]: Skill["react"], u: number): number {
  const v = 2 * u - 1;
  return v < 0 ? usual - (usual - fast) * v * v : usual + (slow - usual) * v * v * v;
}

export function drift(u: number): number {
  const v = 2 * u - 1;
  return 2.2 * v * Math.abs(v);
}

const turned = (a: Shape, b: Shape): boolean => a.st !== b.st || a.doing !== b.doing || a.sf < b.sf;

export class Eyes {
  private readonly seed: number;
  private views: View<Pose>[] = [];
  private gazes = new Map<number, Gaze>();
  private due = new Map<number, Spotted>();

  constructor(seed: number) {
    this.seed = seed;
  }

  clone(): Eyes {
    const e = new Eyes(this.seed);
    e.views = this.views.slice();
    e.gazes = new Map(this.gazes);
    e.due = new Map(this.due);
    return e;
  }

  private dice(a: number, b: number): number {
    let h = Math.imul(this.seed ^ a, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }

  private wait(skill: Skill, u: number, pace: number): number {
    return Math.round(Math.max(skill.react[0], lapse(skill.react, u) * pace));
  }

  private follow(now: number, f: Shape, skill: Skill, pace: number): Pose {
    const g = this.gazes.get(f.slot);
    const fresh = !g || turned(f, g.last);
    const last = { ...f, since: fresh ? now : g.last.since };
    if (!g) {
      this.gazes.set(f.slot, { last, pose: last, coming: [], tank: 1 });
      return last;
    }
    const coming = fresh ? [...g.coming, [now + this.wait(skill, this.dice(now, f.slot), pace), last] as const] : g.coming;
    const n = coming.findLastIndex(([at]) => at <= now);
    this.gazes.set(f.slot, { ...g, last, pose: n < 0 ? g.pose : coming[n]![1], coming: n < 0 ? coming : coming.slice(n + 1) });
    return last;
  }

  private spot(now: number, t: Threat, eyed: number, skill: Skill, strain: number): void {
    if (this.due.has(t.id)) return;
    const g = this.gazes.get(t.by)?.last;
    const pace = t.by === eyed ? strain : strain * skill.aside * (this.dice(t.id, 6) < skill.blank ? UNSEEN : 1);
    const lair = this.views.at(-2)?.threats.some((o) => o.kind === "lurk" && o.by === t.by && o.source === t.source && this.due.get(o.id)!.at <= now && len2(o.x - t.x, o.z - t.z) < NEST);
    const ready = lair && this.dice(t.id, 6) >= skill.blank ? Math.round(READY.least + this.dice(t.id, 5) * READY.more) : Infinity;
    const wave = g?.doing === t.source ? Math.floor(Math.max(0, now - g.since - (PLAYS.get(t.source)?.def.spawns?.[0]?.at ?? 0)) / WAVE) : 0;
    this.due.set(t.id, { at: now + Math.min(ready, this.wait(skill, this.dice(t.id, 5), pace)), since: g?.doing === t.source ? g.since + wave * WAVE : now });
  }

  private expect(me: Fighter, f: Foe, { brink }: Skill): Threat | undefined {
    const a = PLAYS.get(f.doing)?.def;
    const s = a?.spawns?.[0];
    if (!s) return undefined;
    const told = { id: -9 - f.slot, by: f.slot, source: f.doing, target: me.slot, hold: 0, lunge: 0 };
    const guns = s.shot.kind === "drone" && f.target === me.slot ? volley(s.shot, f.sf - s.at) : undefined;
    if (guns) return { ...told, ...guns, kind: "gun", x: me.x, y: me.y, z: me.z, vx: 0, vy: 0, vz: 0, home: 0, since: f.since };
    if (PLACED.has(s.shot.kind) && !(s.shot.run && s.shot.dmg)) return undefined;
    if (spreads(s.shot)) {
      const past = s.at + s.shot.life - f.sf;
      return past > 0 ? { ...told, kind: "pulse", x: f.x, y: f.y + s.from[1], z: f.z, vx: 0, vy: 0, vz: 0, r: widest(s.shot), home: 0, due: s.at - f.sf, past, since: f.since } : undefined;
    }
    if (f.target !== me.slot) return undefined;
    const wave = a.loop ? Math.floor(Math.max(0, f.sf - s.at) / WAVE) : 0;
    const since = f.since + wave * WAVE;
    const flown = f.sf - s.at - wave * WAVE;
    const beam = s.shot.kind === "laser";
    const [first, last] = brink ? [-brink, -1] : [READY.least + Math.floor(this.dice(since, f.slot + 16) * READY.more), WAVE];
    if ((!beam && flown < first) || flown > last) return undefined;
    const [dx, dy, dz] = [me.x - f.x, me.y - f.y, me.z - f.z];
    const v = (s.shot.run ?? s.shot.speed) / Math.max(1, len3(dx, dy, dz));
    const out = beam ? 0 : v * flown;
    return {
      ...told, kind: beam ? "beam" : "shot", x: f.x + dx * out, y: f.y + SYSTEM.body.center + dy * out, z: f.z + dz * out, vx: dx * v, vy: dy * v, vz: dz * v,
      r: s.shot.radius, home: s.shot.home, due: beam ? Math.max(0, 1 / v - flown) : 0, past: 0, since,
    };
  }

  private known(t: Threat, v: View<Pose>, now: number, ripe: boolean): boolean {
    if (t.id >= 0) return this.due.get(t.id)!.at <= now;
    const { pose } = this.gazes.get(t.by)!;
    return pose.rush > 0 && (ripe || v.foes.some((f) => f.slot === t.by && f.since === pose.since));
  }

  private mine(old: Own, now: Own): Own {
    const { ray } = old;
    const led = this.views.findLast((v) => v.own.led !== undefined)?.own.led;
    const turned = this.views.reduce((n, v, i) => n + (i ? (v.own.ray?.turn ?? 0) : 0), 0);
    return { ...old, yaw: led ? now.yaw : old.yaw, shots: [...old.shots, ...now.shots], relays: [...old.relays, ...now.relays], crew: old.crew || now.crew, ray: ray && { ...ray, yaw: ray.yaw - turned } };
  }

  watch(w: World, me: Fighter, skill: Skill, strain: number): Sight {
    const now = w.frame;
    const eyed = aimedAt(me);
    const view = look(w, me);
    const { views } = this;
    views.push({ ...view, foes: view.foes.map((f) => this.follow(now, f, skill, f.slot === eyed ? strain : strain * skill.aside)) });
    while (views.length > skill.track + 1) views.shift();
    for (const t of view.threats) if (t.id >= 0) this.spot(now, t, eyed, skill, strain);
    const old = views[0]!;
    const lag = views.length - 1;
    const foes = old.foes.map((f): Foe => {
      const g = this.gazes.get(f.slot)!;
      const { pose } = g;
      const same = f.since === pose.since;
      const spent = now - pose.since;
      const tank = Math.min(1, Math.max(0, g.tank - f.burn));
      this.gazes.set(f.slot, { ...g, tank });
      return {
        ...f, x: f.x + f.vx * lag, y: f.y + f.vy * lag, z: f.z + f.vz * lag, st: pose.st, sf: spent, doing: pose.doing, since: pose.since,
        left: Math.round(pose.left * (1 + skill.blur * strain * drift(this.dice(pose.since, f.slot + 8)))) - spent, rush: pose.rush, hard: pose.hard,
        wall: same && f.wall, trap: same && f.trap, slip: Math.max(0, pose.slip - spent), tank: 0.5 + (tank - 0.5) * skill.thrift,
      };
    });
    const threats: Threat[] = [];
    const met = new Set<number>();
    views.forEach((v, i) => {
      const gone = lag - i;
      for (const t of v.threats) {
        if (met.has(t.id) || !this.known(t, v, now, gone >= skill.react[0])) continue;
        met.add(t.id);
        threats.push({ ...t, x: t.x + t.vx * gone, y: t.y + t.vy * gone, z: t.z + t.vz * gone, hold: Math.max(0, t.hold - gone), due: t.due - gone, past: t.past - gone, since: t.id < 0 ? this.gazes.get(t.by)!.pose.since : this.due.get(t.id)!.since });
      }
    });
    for (const f of foes) {
      const t = this.expect(me, f, skill);
      if (t && !threats.some((o) => o.by === t.by && o.source === t.source && o.since === t.since)) threats.push(t);
    }
    if (this.due.size > CROWD) {
      const near = new Set(views.flatMap((v) => v.threats.map((t) => t.id)));
      this.due = new Map([...this.due].filter(([id]) => near.has(id)));
    }
    return { ...old, lag, foes, threats, own: this.mine(old.own, view.own) };
  }
}
