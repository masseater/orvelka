import { type ActionDef, BURSTS, CMD, CPU, MACHINES, type MoveKey, SYSTEM, type Wits, actionsOf, formAfter, isMelee, runFor, trunk, witsAt, type Fork, type Lever } from "../tuning.ts";
import { beat, burstOpen, cutOpen, emptied, firesAt, forksNow, moveKey, routeLive, routeOpen } from "../sim/cancel.ts";
import { dashCost, landingFrames, rushRate, stepShut } from "../sim/fighter.ts";
import { BTN, NEUTRAL, packPad, unpackPad, type Pad } from "../sim/input.ts";
import { braced, downRate } from "../sim/hit.ts";
import { legsOf } from "../sim/legs.ts";
import { unloaded } from "../sim/magazine.ts";
import { atan2, clamp, cos, len2, len3, sin, wrap } from "../sim/math.ts";
import { limp, rouseIn } from "../sim/rouse.ts";
import { groundAt, segmentHit } from "../sim/stage.ts";
import { ST, type Fighter, type World, aimedAt, alive, ammoSlot, burstOf, bySlot, fixed, isReacting, meleeOf, spec, stageOf } from "../sim/state.ts";
import { BOOK, BUTTONS, CHOPS, LEVER, PLAYS, WINGS, type Chop, type Play } from "./book.ts";
import { type Blow, type Stroke, type Way, type Wound, countedHits, land, later, prospect, strokeOf, turnsFrom, waysFrom } from "./combo.ts";
import { type Foe, type Gap, type Life, type Mate, type Own, type Place, type Sight, type Threat, gapOf, miss, nears, pressed, stamina, toll, watched } from "./eye.ts";
import { Eyes, type Skill, drift, lapse } from "./notice.ts";

type X = Pad["x"];
type Y = Pad["y"];
type Pick<T> = [T, number][];
type Will = "trade" | "wait" | "push" | "back" | "help";

const STEP = 1 << 20;
const LIFT_SHOT = 1 << 21;
const LIFT_MELEE = 1 << 22;
const FACES = BTN.shot | BTN.melee | BTN.sub | BTN.spShot | BTN.spMelee | BTN.burst;
const WAYS: readonly (readonly [X, Y])[] = [[1, 0], [-1, 0], [1, 1], [-1, 1], [0, 1], [1, -1], [-1, -1], [0, -1]];
const SIDES = WAYS.filter(([x, y]) => !x || !y);
const to = (x: X, y: Y, btn = 0): number => packPad({ x, y, btn });
const blocked = (w: Place, me: Fighter, f: Foe): boolean => segmentHit(w.stage, me.x, me.y + 12, me.z, f.x, f.y + SYSTEM.body.center, f.z) >= 0;
const up = (f: Mate): boolean => f.st !== ST.dead && f.st !== ST.enter;
const arrival = (q: Play, { foe, d }: Scene): number => {
  const { brisk, loft } = SYSTEM.shot;
  const { lead, pace, skip } = limp(foe) ? q.swift : q;
  return q.toss && limp(foe) ? lead - loft + Math.min(loft, Math.max(brisk, d / q.toss)) : lead + Math.max(0, d - skip) / pace;
};
const brawn = (dmg: number): number => Math.min(1.8, Math.max(0.6, dmg / 75));
const waiting = (q: Play, { own }: Scene): number => (q.relayed ? own.relays.reduce((n, r) => (r.id === q.id ? n + r.dmg : n), 0) : 0);
const lifeOf = (machine: number, hp: number): Life => ({ cost: MACHINES[machine]!.cost, full: MACHINES[machine]!.hp, hp });
const shoots = ({ def }: Play): boolean => (def.spawns?.[0]?.shot.dmg ?? 0) > 0;
const chargeShotOf = (me: Fighter): Play => PLAYS.get(spec(me).actions.chargeShot.id)!;
const awaitsPress = ({ next, input }: Fighter): boolean => next !== 0 || (input.cmd !== CMD.none && input.cmdAge <= SYSTEM.input.buffer);
const flungAwayAt = (me: Fighter): number => {
  const blow = stageOf(me) ?? me.act?.blow;
  return blow?.hit === "knock" ? (blow.launch?.[0] ?? SYSTEM.react.push.knock) : 0;
};
const catchesUp = ({ dive, glide }: ActionDef, flungAway: number): boolean => dive === undefined || Math.max(dive.speed, glide?.speed ?? 0) >= flungAway;
const many = (n: number, word: number): number[] => Array.from({ length: n }, () => word);
const shut = (f: Fighter, yaw: number, x: number, z: number, at: number): boolean => {
  const b = f.act?.barrier;
  return b !== undefined && f.af + at >= b.from && f.af + at <= b.to && (b.around === true || Math.abs(wrap(atan2(x - f.x, z - f.z) - yaw)) < SYSTEM.react.barrierArc);
};

interface Mind {
  seed: number;
  queue: number[];
  odds: Map<string, number>;
  held: number;
  spray: number;
  brim: number;
  wait: number;
  muse: number;
  set: number;
  glance: number;
  share: number;
  rest: number;
  nap: number;
  spark: number;
  keen: number;
  x: X;
  y: Y;
  leg: number;
  float: number;
  trips: number;
  stay: number;
  high: number;
  skips: number;
  cutStepAt: number;
  sink: boolean;
  trick: string;
  next: string;
  late: number;
  will: Will;
  till: number;
  heat: number;
  hits: number;
  hps: readonly number[];
  struck: readonly { at: number; slot: number; blow: Blow }[];
  wound: Wound | null;
  halted: number;
}

interface Scene {
  foe: Foe;
  d: number;
  gap: Gap | null;
  read: number;
  red: boolean;
  own: Own;
  hot: boolean;
  shelled: boolean;
  seen: boolean;
  blind: boolean;
  bow: number;
  surge: boolean;
  closing: boolean;
  chased: boolean;
  afar: boolean;
  near: number;
  far: number;
  mate: Mate | undefined;
  mateHot: boolean;
  mateInWay: boolean;
}

interface Compass {
  fx: number;
  fz: number;
  rx: number;
  rz: number;
}

function compass(me: Fighter, f: Foe | undefined): Compass {
  const dx = f ? f.x - me.x : 0;
  const dz = f ? f.z - me.z : 0;
  const d = len2(dx, dz);
  const [fx, fz] = d > 0.5 ? [dx / d, dz / d] : [sin(me.yaw), cos(me.yaw)];
  return { fx, fz, rx: -fz, rz: fx };
}

function strays(a: { x: number; z: number }, x: number, z: number, p: { x: number; z: number }): number {
  const [ux, uz] = [x - a.x, z - a.z];
  const k = Math.min(1, ((p.x - a.x) * ux + (p.z - a.z) * uz) / Math.max(1, ux * ux + uz * uz));
  return k > 0 ? len2(a.x + ux * k - p.x, a.z + uz * k - p.z) : Infinity;
}

function risk(t: Threat, a: Fighter, x: number, z: number, W: Wits["way"]): number {
  if (t.kind === "beam") return enters(t, a, x, z, t.r + W.clear) ? W.trap : 0;
  if (t.kind === "lurk") return len2(t.x - a.x, t.z - a.z) >= t.r && strays(a, x, z, t) < t.r ? W.lurk : 0;
  return t.kind === "mine" && a.y - t.y < t.r + W.clear && strays(a, x, z, t) < t.r + W.clear ? W.trap : 0;
}

function enters(t: Threat, a: { x: number; z: number }, x: number, z: number, near: number): boolean {
  const l = Math.max(0.01, len2(t.vx, t.vz));
  const [ux, uz] = [t.vx / l, t.vz / l];
  if ((x - t.x) * ux + (z - t.z) * uz < 0) return false;
  const was = (a.x - t.x) * uz - (a.z - t.z) * ux;
  const now = (x - t.x) * uz - (z - t.z) * ux;
  return Math.abs(now) < near || was * now < 0;
}

export class Cpu {
  readonly slot: number;
  level: number;
  private readonly wits: Wits;
  private eyes: Eyes;
  private m: Mind;

  constructor(slot: number, level: number, seed: number, wits = witsAt(level)) {
    this.slot = slot;
    this.level = level;
    this.wits = wits;
    const own = (seed * 7919 + slot * 104729 + 17) >>> 0 || 1;
    this.eyes = new Eyes(own);
    this.m = {
      seed: own, queue: [], odds: new Map(), held: 0, spray: 0, brim: 0, wait: 0, muse: 0, set: 0, glance: 60, share: 0.5, rest: 0, nap: 0, spark: 0, keen: 60, x: slot % 2 ? -1 : 1, y: 0, leg: 0, float: 0, trips: 0,
      stay: 0, high: 0, skips: 0, cutStepAt: 0, sink: false, trick: "", next: "", late: 0, will: "trade", till: 0, heat: 0, hits: 0, hps: [], struck: [], wound: null, halted: 0,
    };
  }

  clone(): Cpu {
    const c = new Cpu(this.slot, this.level, 0, this.wits);
    c.eyes = this.eyes.clone();
    c.m = { ...this.m, queue: this.m.queue.slice(), odds: new Map(this.m.odds) };
    return c;
  }

  think(w: World): number {
    const me = bySlot(w, this.slot);
    if (!me) return NEUTRAL;
    const m = this.m;
    if (w.halt > 0) {
      m.halted++;
      return packPad(me.input as Pad);
    }
    const here: Place = { stage: w.stage, frame: w.frame - m.halted };
    const seen = this.eyes.watch(w, me, this.skill, 1 + this.stress * this.wits.heat.slow, here.frame);
    if (w.over) return NEUTRAL;
    if (m.wait > 0) m.wait--;
    if (m.muse > 0) m.muse--;
    if (m.set > 0) m.set--;
    if (m.glance > 0) m.glance--;
    if (m.rest > 0) m.rest--;
    if (m.spark > 0) m.spark--;
    if (m.keen > 0) m.keen--;
    if (m.till > 0) m.till--;
    m.heat = Math.max(0, m.heat - this.wits.heat.cool);
    this.feel(w, me, seen, here.frame);
    if (!alive(me)) {
      this.forget();
      m.held = 0;
      m.heat = 0;
      return NEUTRAL;
    }
    return this.press(me, isReacting(me) ? this.suffer(here, me, seen) : this.fight(here, me, seen));
  }

  private feel(w: World, me: Fighter, seen: Sight, now: number): void {
    const m = this.m;
    const foes = w.fighters.filter((f) => f.team !== me.team);
    const cut = me.mHits > m.hits ? foes.filter((f, i) => f.hp < m.hps[i]!) : [];
    const v = cut.find((f) => f.slot === aimedAt(me)) ?? cut[0];
    const d = meleeOf(me) ?? me.act;
    if (v && d) {
      const blows = countedHits(d, me.mStage);
      const rate = downRate(me, isMelee(d) || d.blow !== undefined);
      const fresh = blows.slice(Math.min(m.hits, blows.length - 1), me.mHits).map((b) => ({ at: now, slot: v.slot, blow: { ...b, at: 0, down: b.down * rate } }));
      m.struck = [...m.struck, ...fresh].filter((q) => q.at > now - seen.lag);
      const mine = m.struck.filter((q) => q.slot === v.slot).map((q) => q.blow);
      m.wound = { ...land({ blows: mine, free: 0, bound: true }, seen.foes.find((f) => f.slot === v.slot)!.wound, 1), at: 0, gain: 0 };
    }
    m.hits = me.mHits;
    m.hps = foes.map((f) => f.hp);
    const justFelled = m.wound !== null && (m.wound.hp <= 0 || m.wound.down >= SYSTEM.damage.downLimit) ? m.struck.findLast((q) => q.at > now - seen.lag) : undefined;
    if (justFelled) seen.foes.find((f) => f.slot === justFelled.slot)!.out = 1;
  }

  private get skill(): Skill {
    return CPU.levels[this.level]!;
  }

  private get stress(): number {
    return this.m.heat * (1 - this.skill.focus * this.wits.heat.calm);
  }

  private get bent() {
    return this.wits[this.m.will];
  }

  private forget(): void {
    const m = this.m;
    m.queue.length = 0;
    m.spray = 0;
    m.next = "";
    m.trick = "";
    m.sink = false;
    m.float = 0;
  }

  private r(): number {
    let x = this.m.seed;
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    this.m.seed = x >>> 0;
    return this.m.seed / 4294967296;
  }

  private odds(key: string): number {
    const { odds } = this.m;
    const k = odds.get(key);
    if (k !== undefined) return k;
    const v = this.r();
    odds.set(key, v);
    if (odds.size > 64) odds.delete(odds.keys().next().value!);
    return v;
  }

  private roll(key: string, p: number): boolean {
    return this.odds(key) < p;
  }

  private guess(key: string): number {
    return drift(this.odds(key)) * this.skill.blur * (1 + this.stress * this.wits.heat.blur);
  }

  private touch(): number {
    const [least, more] = this.skill.tap;
    return least + Math.floor(this.r() * (more + 1));
  }

  private draw<T>(list: Pick<T>, u = this.r()): T | undefined {
    let at = u * list.reduce((n, [, v]) => n + v, 0);
    for (const [q, v] of list) if ((at -= v) <= 0) return q;
    return undefined;
  }

  private press(me: Fighter, word: number): number {
    const m = this.m;
    const i = me.input;
    const p = unpackPad(word & 0xfffff);
    const lift = (word & LIFT_SHOT ? BTN.shot : 0) | (word & LIFT_MELEE ? BTN.melee : 0);
    if (m.spray > 0) m.spray--;
    p.btn |= (m.held | (m.spray > 0 ? BTN.shot : 0)) & ~lift;
    const turned = p.x !== i.x || p.y !== i.y;
    if (!(word & STEP) && turned && (p.x || p.y) && !(p.btn & ~i.btn & FACES)) {
      const twice = i.tapAge < SYSTEM.input.doubleTap && i.tapX === p.x && i.tapY === p.y;
      if (twice || (p.x === 0 && p.y === 1 && i.downAge < SYSTEM.input.guardWindow)) {
        if (p.x === 0) p.x = m.x || 1;
        else p.y = p.y === 0 ? 1 : 0;
      }
    }
    return packPad(p);
  }

  private pad(btn = 0): number {
    return to(this.m.x, this.m.y, btn);
  }

  private clear(me: Fighter): boolean {
    const i = me.input;
    const n = SYSTEM.input.chord;
    return !((i.btn & BTN.shot && i.shotAge < n) || (i.btn & BTN.melee && i.meleeAge < n) || (i.btn & BTN.jump && i.jumpAge < n));
  }

  private full(me: Fighter, btn: number): boolean {
    const need = spec(me).charge;
    return btn === BTN.shot ? me.input.shotHold >= need.shot : me.input.meleeHold >= need.melee;
  }

  private taste(q: Play): number {
    return this.wits.use?.[q.id] ?? q.weight;
  }

  private stocked(me: Fighter, q: Play): boolean {
    return actionsOf(spec(me))[q.slot]?.ammo === undefined || me.ammo[q.slot]! >= 1;
  }

  private lean(me: Fighter, seen: Sight, key: string): [Pad["x"], Pad["y"]] {
    const W = this.wits.hurt;
    if (this.roll(`${key}o`, W.upright)) return [0, 0];
    const side = this.roll(`${key}s`, 0.5) ? 1 : -1;
    return [side, seen.foes.some((f) => !f.out && len2(f.x - me.x, f.z - me.z) < W.crowd) ? -1 : 0];
  }

  private suffer(w: Place, me: Fighter, seen: Sight): number {
    const L = this.skill;
    const W = this.wits.hurt;
    const m = this.m;
    this.forget();
    m.till = 0;
    m.heat = Math.min(1, m.heat + this.wits.heat.hurt);
    if (me.st === ST.down) {
      if (m.nap === 0) m.nap = W.lie + Math.floor(this.r() * W.lieMore);
      return me.sf < m.nap ? NEUTRAL : to(...this.lean(me, seen, `d${w.frame - me.sf}`), BTN.jump);
    }
    if (me.st === ST.getUp) return NEUTRAL;
    const key = `u${w.frame - me.sf}`;
    if (me.burstLeft === 0 && seen.own.ex >= BURSTS[me.burstType]!.escapeAt && me.sf === Math.round(lapse(L.react, this.odds(`e${key}`))) && this.r() < L.punish * (me.hp < me.hpMax * W.weak ? W.breakWeak : W.break)) return to(0, 0, BTN.burst);
    if (rouseIn(me) === 0 && this.roll(key, W.ukemi * (1 + L.thrift)) && this.r() < W.quick) return to(...this.lean(me, seen, key), BTN.jump);
    return NEUTRAL;
  }

  private fight(w: Place, me: Fighter, seen: Sight): number {
    const m = this.m;
    m.nap = 0;
    const flying = me.st === ST.morph;
    const dodge = flying ? null : this.defend(w, me, seen);
    if (dodge) {
      this.forget();
      m.queue = dodge;
      m.set = this.wits.dodge.set;
    }
    if (m.queue.length) return m.queue.shift()!;
    const foe = seen.foes.find((f) => f.slot === aimedAt(me));
    if (!foe) return flying ? NEUTRAL : this.pad();
    this.charge(me, len2(foe.x - me.x, foe.z - me.z));
    const turn = this.choose(w, me, seen);
    if (turn !== undefined) return turn;
    const mateHot = seen.mate !== undefined && this.hounded(seen, seen.mate);
    if (m.till === 0 || (mateHot && m.will !== "help" && this.roll(`h${w.frame >> 6}`, this.skill.focus))) this.resolve(me, foe, seen, mateHot);
    const s = this.scene(w, me, foe, seen, mateHot);
    if (foe.out || foe.st === ST.down || !s.red) m.spray = 0;
    if (me.mk) return this.slash(w, me, s, seen);
    if (me.st === ST.act && me.act) return this.finish(w, me, s, seen);
    return this.reload(w, me) ?? this.strike(w, me, s) ?? (flying ? this.soar(w, me, s, seen) : this.move(w, me, s, seen));
  }

  private reload(w: Place, me: Fighter): number | undefined {
    const main = BOOK[me.machine]![me.mode]!.find((q) => q.weapon === "main");
    if (!main || me.loading || !unloaded(me, main.def) || !this.clear(me) || !this.roll(`z${w.frame >> 4}`, this.skill.thrift)) return undefined;
    return !me.act || (ammoSlot(me.act) === main.slot && emptied(me.act, me.af - this.m.late)) ? this.tap(me, this.m.x, this.m.y, BTN.shot) : undefined;
  }

  private dry(me: Fighter, key: MoveKey | "block"): number {
    return actionsOf(spec(me)).reduce((n, a, k) => (a?.ammo?.regain?.[key] ?? a?.ammo?.regain?.[trunk(key) as MoveKey] ? Math.max(n, 1 - me.ammo[k]! / a!.ammo!.max) : n), 0);
  }

  private hounded(seen: Sight, f: Mate): boolean {
    return up(f) && (f.st === ST.land || (f.st >= ST.stagger && f.st <= ST.getUp) || (!f.grounded && f.boost < SYSTEM.boostMax * 0.2)) && pressed(seen, f.slot, f.x, f.z);
  }

  private resolve(me: Fighter, foe: Foe, seen: Sight, mateHot: boolean): void {
    const L = this.skill;
    const W = this.wits.will;
    const m = this.m;
    const order = seen.mate?.order ?? 0;
    const lead = (me.boost / SYSTEM.boostMax - foe.tank) * L.thrift;
    const weak = me.hp < me.hpMax * W.weak ? 1 + L.focus : 1;
    const crowd = seen.foes.filter((f) => f.target === me.slot && !f.out).length > 1 ? 1 + W.crowd : 1;
    const bold = (order === 1 ? 2 : order === 2 ? 0.3 : 1) * (0.4 + 0.6 * L.aggression);
    m.will = this.draw<Will>([
      ["trade", W.trade],
      ["wait", foe.out ? 0 : W.wait * (1 + Math.max(0, lead) * W.lead)],
      ["push", foe.out ? 0 : (W.push + spec(me).character.style.melee * W.blade) * bold * (1 + Math.max(0, lead) * W.lead) * (me.burstLeft > 0 ? W.burst : 1)],
      ["back", W.back * weak * crowd * (1 + Math.max(0, -lead) * W.behind) * (me.burstLeft > 0 ? 0 : 1)],
      ["help", mateHot ? W.help * L.focus : 0],
    ]) ?? "trade";
    m.till = W.least + Math.floor(this.r() * W.more);
  }

  private scene(w: Place, me: Fighter, foe: Foe, seen: Sight, mateHot: boolean): Scene {
    const { mate } = seen;
    const order = mate?.order ?? 0;
    const [near, far] = spec(me).character.range;
    const W = this.wits.stand;
    const { share } = this.m;
    const scale = (order === 1 ? W.pushed : order === 2 ? W.held : 1) * (mate === undefined || !up(mate) || me.burstLeft > 0 || share === 0.5 ? 1 : share < 0.5 ? 1 + W.back * this.skill.focus : 1 - W.front * this.skill.focus) * this.bent.range;
    const dx = foe.x - me.x;
    const dz = foe.z - me.z;
    return {
      foe, d: len3(dx, foe.y - me.y, dz), gap: gapOf(w, foe, me.slot), read: 1 + this.guess(`q${foe.slot}.${foe.since}`), red: seen.own.red, own: seen.own, near: near * scale, far: far * scale, mate, mateHot,
      mateInWay: mate !== undefined && up(mate) && strays(me, foe.x, foe.z, mate) < this.wits.pick.clearOfMate && this.roll(`mate${w.frame >> 5}`, this.skill.focus),
      hot: pressed(seen, me.slot, me.x, me.z), shelled: pressed(seen, me.slot, me.x, me.z, false), closing: nears(foe, me),
      chased: seen.foes.some((f) => f.target === me.slot && !f.out && len2(f.x - me.x, f.z - me.z) < W.chase && nears(f, me)), afar: watched(seen, me, SYSTEM.fog.clear), seen: watched(seen, me), blind: false,
      bow: Math.abs(wrap(atan2(dx, dz) - seen.own.yaw)), surge: seen.threats.some((t) => t.kind === "pulse" && t.by === foe.slot && t.past > 0),
    };
  }

  private step(me: Fighter, side: X, back: Y, hold = Math.max(this.touch(), this.wits.walk.holdStep)): number[] {
    const m = this.m;
    const W = this.wits.walk;
    const [x, y]: [X, Y] = stepShut(me, side, back) ? [side ? (-side as X) : m.x || 1, 0] : [side, back];
    const p = to(x, y) | STEP;
    m.cutStepAt = this.r() < W.rideWholeStep ? Infinity : W.stepFor + Math.floor(this.r() * W.stepForMore);
    const same = me.input.x === x && me.input.y === y;
    return [...many(same ? this.touch() : 0, NEUTRAL), ...many(this.touch(), p), ...many(this.touch(), NEUTRAL), ...many(hold, p)];
  }

  private dash(me: Fighter): number {
    const m = this.m;
    const i = me.input;
    const W = this.wits.walk;
    const n = SYSTEM.input.chord;
    const off = Math.max(0, i.btn & BTN.shot ? n - i.shotAge : 0, i.btn & BTN.melee ? n - i.meleeAge : 0, i.btn & BTN.jump ? this.touch() : 0);
    m.leg = W.leg + Math.floor(((this.r() + this.r()) / 2) * W.legMore);
    m.float = 0;
    m.trips--;
    m.queue = [...many(off, this.pad()), ...many(this.touch(), this.pad(BTN.jump)), ...many(this.touch(), this.pad()), ...many(this.touch(), this.pad(BTN.jump))];
    return m.queue.shift()!;
  }

  private taps(me: Fighter): number {
    return me.input.jumpAge < SYSTEM.input.doubleTap ? 0 : 2 * this.skill.tap[0];
  }

  private hopOutOfStep(me: Fighter, brief: boolean): number {
    const W = this.wits.walk;
    this.hang();
    this.m.queue = [...many(me.input.btn & BTN.jump ? this.touch() : 0, this.pad()), ...many(brief ? this.touch() : W.hop + Math.floor(this.r() * W.hopMore), this.pad(BTN.jump))];
    return this.m.queue.shift()!;
  }

  private leap(): number {
    const W = this.wits.walk;
    this.hang();
    this.m.queue = [...many(2 + Math.floor(this.r() * W.coastBeforeHop), NEUTRAL), to(0, 0, BTN.jump), ...many(W.hop + Math.floor(this.r() * W.hopMore), this.pad(BTN.jump))];
    return this.m.queue.shift()!;
  }

  private release(): number {
    this.hang();
    this.m.queue = many(4, NEUTRAL);
    return NEUTRAL;
  }

  private hang(): void {
    const W = this.wits.walk;
    this.m.float = Math.floor((W.float + this.r() * W.floatMore) * this.bent.float);
  }

  private aside(w: Place, me: Fighter, seen: Sight, dx: number, dz: number): X {
    const m = this.m;
    const b = compass(me, seen.foes.find((f) => f.slot === me.target));
    const off = dx * b.rx + dz * b.rz;
    const x: X = Math.abs(off) <= 2.5 ? m.x || (this.r() < 0.5 ? 1 : -1) : off > 0 ? -1 : 1;
    const e = w.stage.half - 14;
    return Math.abs(me.x + b.rx * x * 38) > e || Math.abs(me.z + b.rz * x * 38) > e ? (-x as X) : x;
  }

  private across(w: Place, me: Fighter, seen: Sight, t: Threat, key: string, ways: typeof WAYS = SIDES.filter(([x, y]) => !stepShut(me, x, y) && (x !== 0 || y < 0 || me.input.downAge >= SYSTEM.input.guardWindow))): readonly [X, Y] {
    const m = this.m;
    const W = this.wits.dodge;
    const side = m.x || (this.r() < 0.5 ? 1 : -1);
    if (this.roll(`h${key}`, this.skill.noise * W.habit)) return [side, 0];
    const b = compass(me, seen.foes.find((f) => f.slot === aimedAt(me)));
    const wind = 3 * this.skill.tap[0];
    const [dx, dz] = [t.x - me.x - me.vx * wind, t.z - me.z - me.vz * wind];
    const [nx, nz] = t.lunge || t.kind === "rush" || t.kind === "gun" ? [-dx, -dz] : [t.vx, t.vz];
    const l = Math.max(0.01, len2(nx, nz));
    let best = -1e9;
    let way: readonly [X, Y] = [side, 0];
    for (const [x, y] of ways) {
      const q = W.stride / len2(x, y);
      const [ux, uz] = [(b.fx * y + b.rx * x) * q, (b.fz * y + b.rz * x) * q];
      const v = Math.min(W.stride, Math.abs((dx - ux) * nz - (dz - uz) * nx) / l) + this.room(w, me, seen, me.x + ux * 2, me.z + uz * 2) * W.wary + (x === side ? 1 : 0) - (y ? 1 : 0);
      if (v <= best) continue;
      best = v;
      way = [x, y];
    }
    return way;
  }

  private guard(frames: number): number[] {
    return [...many(this.touch(), to(0, -1) | STEP), ...many(Math.max(8, Math.round(frames)), to(0, 1) | STEP)];
  }

  private defend(w: Place, me: Fighter, seen: Sight): number[] | null {
    const L = this.skill;
    const W = this.wits.dodge;
    const m = this.m;
    if (m.set > 0 || fixed(me) || (me.st === ST.step && me.sf < 8) || me.st === ST.land || me.st === ST.guard || me.st === ST.burst || me.st === ST.recoil) return null;
    const stuck = me.st === ST.act && !me.mk && me.act?.weapon !== "melee" && !(me.burstLeft > 0 && BURSTS[me.burstType]!.shotStep) && !routeOpen(me, "step");
    const free = me.st !== ST.act && !me.act;
    const book = BOOK[me.machine]![me.mode]!;
    const brink = L.brink && L.brink + (this.sinking(w, me) ? landingFrames(me) : 0);
    const b = compass(me, seen.foes.find((f) => f.slot === aimedAt(me)));
    const faced = (x: number, z: number): boolean => (x - me.x) * b.fx + (z - me.z) * b.fz > len2(x - me.x, z - me.z) * W.front;
    for (const t of seen.threats) {
      if (t.kind === "lurk") continue;
      if (t.kind === "mine") {
        if (len2(t.x - me.x, t.z - me.z) < W.mine && this.roll(`m${t.id}`, L.step)) {
          m.x = this.aside(w, me, seen, t.x - me.x, t.z - me.z);
          m.y = -1;
        }
        continue;
      }
      const deed = `${t.by}.${t.source}.${t.since}`;
      if (t.kind === "pulse") {
        const [dx, dz] = [me.x - t.x, me.z - t.z];
        const inside = t.r + W.clear - len3(dx, me.y + SYSTEM.body.center - t.y, dz);
        const leaving = me.st === ST.dash && dx * me.vx + dz * me.vz > 0.7 * len2(dx, dz) * len2(me.vx, me.vz);
        if (inside > 0 && t.past > 0 && !leaving && me.boost > dashCost(me) && this.roll(`s${deed}`, L.step)) return this.flee(w, me, seen, b, t, inside);
        continue;
      }
      if (t.target !== me.slot) continue;
      if (t.kind === "gun") {
        const key = `${deed}.${Math.round(t.past - t.due)}`;
        if (t.past <= 0 || t.due > W.aim || t.due < -2 || len2(t.x - me.x, t.z - me.z) > t.r || len2(me.vx, me.vz) > W.brisk || !this.roll(`s${key}`, L.step)) continue;
        if (stuck) return me.boost > dashCost(me) && this.roll(`f${key}`, L.thrift * W.fleeShot) ? this.escape(w, me, seen, t, key) : null;
        if (me.boost < SYSTEM.boost.step && !me.grounded) continue;
        return this.step(me, ...this.across(w, me, seen, t, key));
      }
      if (t.kind === "rush") {
        if (braced(me) || (me.st === ST.act && me.act !== null && PLAYS.get(me.act.id)?.aim === "ward" && me.af <= PLAYS.get(me.act.id)!.spent)) continue;
        const key = `${t.id}.${t.since}`;
        const d = len3(t.x - me.x, t.y - me.y, t.z - me.z);
        if (d > W.rushFar || t.past < 0 || !this.roll(`r${key}`, W.rush + L.step * W.rushMore)) continue;
        const v = Math.max(1.5, len3(t.vx, t.vy, t.vz));
        if (d - v * Math.max(0, t.due) > t.r + W.slack) continue;
        const ahead = faced(t.x, t.z);
        if (free) {
          const back = book.find((q) => !q.charged && !q.def.evade && (ahead || q.round) && this.stocked(me, q) && (q.def.counter ? t.due <= q.def.counter.to - 10 : q.aim === "ward" && q.near < 20 && (q.tough || t.due >= q.lead) && d - v * q.lead <= q.far * 0.8));
          if (back && this.roll(`w${key}`, W.ward + L.guard * W.wardMore)) return [this.perform(me, back), ...m.queue];
        }
        if (t.due > W.brace + drift(this.odds(`b${key}`)) * W.braceMore) continue;
        if (free && ahead && t.due <= W.block && me.guardCool === 0 && this.roll(`g${key}`, L.guard * W.shield * (1 + this.dry(me, "block") * W.refill))) return this.guard(t.due + 10);
        if (stuck) return me.boost > dashCost(me) && this.roll(`f${key}`, L.thrift * W.fleeRush) ? this.escape(w, me, seen, t, key) : null;
        return t.by !== aimedAt(me) || this.roll(`a${key}`, W.side) ? this.step(me, ...this.across(w, me, seen, t, key)) : this.step(me, 0, -1);
      }
      const key = deed;
      const p = miss(t, me);
      const early = this.odds(`t${key}`);
      const beam = t.kind === "beam";
      const wait = brink === undefined ? (beam ? W.ray + early * W.rayMore : W.due + early * early * W.dueMore) : brink + t.r * W.girth;
      if (p.at < this.latest(t) || p.at > wait || p.off + this.guess(`o${key}`) * W.doubt > (beam ? W.rim : W.off) || shut(me, seen.own.yaw, t.x, t.z, p.at) || !this.roll(`s${key}`, L.step)) continue;
      if (this.clear(me) && this.roll(`v${key}`, W.slip)) {
        const q = book.find((v) => (v.def.evade || (v.def.counter && spec(me).counterShot && p.at > v.lead)) && this.stocked(me, v) && me.boost > (v.def.cost ?? 0) * 1.2 && (free || routeOpen(me, v.key)));
        if (q) {
          [m.x, m.y] = this.across(w, me, seen, t, key);
          return [this.perform(me, q), ...m.queue];
        }
      }
      if (stuck) return me.boost > dashCost(me) && this.roll(`f${key}`, L.brink ? 1 : L.thrift * W.fleeShot) ? this.escape(w, me, seen, t, key) : null;
      if (me.boost < SYSTEM.boost.step && !me.grounded) {
        if (free && p.at > 0 && p.off < W.graze && faced(t.x, t.z) && me.guardCool === 0 && this.roll(`g${key}`, L.guard * W.shieldLow * (1 + this.dry(me, "block") * W.refill))) return this.guard(14);
        continue;
      }
      return this.step(me, ...this.across(w, me, seen, t, key));
    }
    return null;
  }

  private sinking(w: Place, me: Fighter): boolean {
    return !me.grounded && me.y + me.vy * (3 * this.skill.tap[0] + 1) <= groundAt(w.stage, me.x, me.z, me.y);
  }

  private latest(t: Threat): number {
    return t.kind === "beam" ? 0 : this.wits.dodge.last + 2 * this.skill.tap[0];
  }

  private escape(w: Place, me: Fighter, seen: Sight, t: Threat, key: string): number[] {
    [this.m.x, this.m.y] = this.across(w, me, seen, t, key, WAYS);
    const first = this.dash(me);
    return [first, ...this.m.queue];
  }

  private flee(w: Place, me: Fighter, seen: Sight, b: Compass, t: Threat, inside: number): number[] {
    const m = this.m;
    const far = 46;
    let best = -1e9;
    for (const [x, y] of WAYS) {
      const l = len2(x, y);
      const nx = me.x + ((b.fx * y + b.rx * x) / l) * far;
      const nz = me.z + ((b.fz * y + b.rz * x) / l) * far;
      const v = len2(nx - t.x, nz - t.z) / this.wits.way.near + this.room(w, me, seen, nx, nz);
      if (v <= best) continue;
      best = v;
      [m.x, m.y] = [x, y];
    }
    const first = this.dash(me);
    m.leg = Math.ceil(inside / legsOf(spec(me), me.mode).cruise) + this.touch();
    return [first, ...m.queue];
  }

  private room(w: Place, me: Fighter, seen: Sight, x: number, z: number): number {
    const W = this.wits.way;
    const edge = Math.max(Math.abs(x), Math.abs(z)) - (w.stage.half - 26);
    const wall = segmentHit(w.stage, me.x, me.y + 8, me.z, x, me.y + 8, z);
    return (edge > 0 ? -2 - edge / 8 : 0) - (wall >= 0 ? 2.4 * (1 - wall) : 0) - seen.threats.reduce((n, t) => Math.max(n, risk(t, me, x, z, W)), 0);
  }

  private charge(me: Fighter, d: number): void {
    const m = this.m;
    m.brim = this.full(me, BTN.shot) || this.full(me, BTN.melee) ? m.brim + 1 : 0;
    const blade = spec(me).character.style.melee > 0.5;
    if (blade && d < 70 && !this.full(me, BTN.melee)) m.held &= ~BTN.melee;
    const spare = SYSTEM.input.buffer + 2;
    const deaf = me.st === ST.land ? me.sd - me.sf > spare : me.st === ST.act && me.act !== null && me.act.total - me.af > spare;
    if (!deaf || !this.clear(me)) return;
    if (!(m.held & BTN.melee) && !(blade && d < 110) && !routeOpen(me, "melee") && this.wants(me, "chargeMelee")) m.held |= BTN.melee;
    else if (!(m.held & BTN.shot) && !routeOpen(me, "main") && this.wants(me, "chargeShot")) m.held |= BTN.shot;
  }

  private wants(me: Fighter, weapon: "chargeShot" | "chargeMelee"): boolean {
    const q = BOOK[me.machine]![me.mode]!.find((p) => p.weapon === weapon);
    return q !== undefined && this.m.keen === 0 && this.stocked(me, q);
  }

  private choose(w: Place, me: Fighter, seen: Sight): number | undefined {
    const m = this.m;
    if (m.glance > 0) return undefined;
    const W = this.wits.target;
    const { mate } = seen;
    m.glance = W.every + Math.floor(this.r() * W.everyMore);
    if (mate && up(mate)) {
      const [a, b] = me.slot < mate.slot ? [me, mate] : [mate, me];
      const { least } = this.wits.stand;
      const { share } = stamina(seen.own.purse, lifeOf(a.machine, a.hp), lifeOf(b.machine, b.hp), [0.5, least, 1 - least]);
      m.share = a === me ? share : 1 - share;
    }
    if (seen.foes.length < 2) return undefined;
    const L = this.skill;
    const cur = seen.foes.find((f) => f.slot === me.target);
    const other = seen.foes.find((f) => f.slot !== me.target);
    const gone = (f: Foe): boolean => f.st === ST.dead || f.st === ST.enter;
    if (!cur || !other || gone(other)) return undefined;
    const life = (f: Foe): Life => lifeOf(f.machine, f.hp);
    const cheap = gone(cur) ? 0 : (toll(seen.gauge, life(other), life(cur)) - toll(seen.gauge, life(cur), life(other))) * W.toll;
    const value = (f: Foe): number => {
      if (gone(f)) return -99;
      const d = len2(f.x - me.x, f.z - me.z);
      let k = -d / W.reach;
      if (f.out || f.st === ST.down) k -= W.out;
      else if (d < spec(me).lock) {
        if (!f.veiled) k += W.red;
        if (gapOf(w, f, me.slot)) k += W.open * L.punish;
        if (f.clad) k -= W.clad * (1 - spec(me).character.style.melee);
      }
      if (f.target === me.slot) k += W.onMe;
      if (f.rush && d < 90) k += W.rushing;
      if (mate && up(mate)) {
        if (f.slot === mate.cutting) k -= W.matesPrey * L.focus;
        if (f.slot === mate.target) k += mate.order === 3 ? 9 : W.together * L.focus;
        if (mate.st >= ST.stagger && mate.st <= ST.knock && len2(f.x - mate.x, f.z - mate.z) < 50) k += W.rescue * L.focus;
      }
      return k + (f === cur ? cheap : -cheap) * L.focus;
    };
    if (value(other) <= value(cur) + W.keep) return undefined;
    m.till = 0;
    m.queue = many(this.touch(), this.pad(BTN.search));
    return m.queue.shift()!;
  }

  private worth(w: Place, me: Fighter, q: Play, s: Scene, open: Gap | null, linked = false): number {
    const v = s.mateInWay && shoots(q) ? 0 : this.value(w, me, q, s, open, linked);
    if (v <= 0) return 0;
    const W = this.wits.pick;
    return v * (waiting(q, s) ? W.primed : 1) * (!open && q.weapon === "main" && q.def.mode?.set === 0 ? W.hoard : 1);
  }

  private value(w: Place, me: Fighter, q: Play, s: Scene, open: Gap | null, linked: boolean): number {
    const L = this.skill;
    const W = this.wits.pick;
    const m = this.m;
    const a = q.def;
    const weight = this.taste(q);
    if (weight <= 0 || a.evade || s.bow > q.nose + W.nose || !this.stocked(me, q) || (s.surge && (a.blow || a.dive || a.glide?.toward === "enemy"))) return 0;
    if (q.charged ? !this.full(me, q.btn) : q.weapon === "main" && this.full(me, BTN.shot)) return 0;
    if (me.act && !linked && !routeOpen(me, q.key) && !burstOpen(me, q.weapon)) return 0;
    if (a.cost && me.boost < a.cost * 1.3) return 0;
    const inside = s.d >= q.near && s.d <= q.far;
    const down = s.foe.out === 1 || s.foe.st === ST.down;
    const stop = a.move === "stop";
    const load = waiting(q, s);
    if ((q.stays && s.own.shots.includes(q.id)) || (q.hollow && !load)) return 0;
    if (a.assist && !a.join && s.own.crew) return 0;
    if (stop && !q.drops.length && !me.grounded && me.boost < this.reserve(me) * W.spare && this.roll(`e${w.frame >> 5}`, L.thrift)) return 0;
    if (q.aim === "cover" || q.aim === "aid") {
      if (!s.mate || !up(s.mate) || len2(s.mate.x - me.x, s.mate.z - me.z) > q.escort) return 0;
      if (q.aim === "cover") return s.mateHot ? weight * W.cover : 0;
      if (s.hot) return 0;
      if (a.tow) return s.mate.st >= ST.stagger && s.mate.st <= ST.knock && !s.mate.yellow ? weight * 9 * L.focus : 0;
      return s.mate.boost < SYSTEM.boostMax * 0.45 && !s.mate.grounded ? weight * 6 * L.focus : 0;
    }
    const shield = a.barrier !== undefined || q.stays || (linked && !me.mk);
    const falling = q.drops.length > 0 && !me.grounded;
    const bare = stop && s.seen && !shield ? Math.max(0.05, 1 - (open ? W.bareOpen : falling ? W.bareFall : W.bare) * L.thrift * Math.max(0.6, q.spent / 30)) : 1;
    if (q.recall && load) return s.hot || down || !s.red ? 0 : W.recall * brawn(load) * (open ? W.open : 1);
    if (q.aim === "power") {
      const dry = this.dry(me, q.key) > W.dry;
      if (s.hot || s.d < 40 || (s.seen && !dry && this.roll(`e${w.frame >> 5}`, L.thrift))) return 0;
      if (a.mode?.toggle) return this.suits(me, s.d) === me.mode && !dry ? 0 : weight * 6;
      if (a.mode?.release && me.mode < a.mode.release - 1) return 0;
      if (a.mode && formAfter(a, me.mode) === me.mode) return 0;
      return s.d < s.far * 2 ? weight * W.power : 0;
    }
    if (q.aim === "flee") {
      if (a.mode?.toggle && this.suits(me, s.d) !== me.mode) return weight * 4;
      return inside && (s.closing || s.hot) && s.d < Math.max(30, s.near) && !a.mode?.toggle ? weight * W.flee : 0;
    }
    if (q.worn === "fog") return s.afar && !s.hot ? weight * W.veil : 0;
    if (q.worn === "pool") return me.st === ST.morph && me.boost < SYSTEM.boostMax * W.pool ? weight : 0;
    if (q.towed) return s.chased && !s.hot ? weight * W.tow : 0;
    if (q.aim === "setup") return !s.hot && (inside || q.stays) && (down || !open) && (s.red || q.stays) ? weight * (down ? W.setupDown : W.setup) * (s.seen ? 1 - 0.6 * L.thrift : 1) : 0;
    const greenShot = !s.red && q.weapon === "main" && s.d >= q.near && s.d <= q.far * W.greenReach;
    if (down || (!greenShot && (!inside || !s.red)) || (s.blind && !q.over) || this.leavesToMate(s)) return 0;
    if (stop && s.hot && !shield && !q.tough && this.roll(`d${w.frame >> 5}`, L.thrift)) return 0;
    const blunt = a.blow !== undefined || a.assist?.[0]?.blow !== undefined;
    const clad = s.foe.clad && !blunt && !a.spawns?.[0]?.shot.unblockable;
    const wall = (blunt ? s.foe.trap : s.foe.wall && !q.over) ? W.wall : clad ? (q.weapon === "main" ? W.chip : W.wall) : 1;
    const turn = s.bow > SYSTEM.lock.sideArc && a.face === "arc" ? (open ? 0.4 : 0.3 * (1 - L.thrift)) : 1;
    const t = (arrival(q, s) + 1) * s.read;
    const fits = open !== null && t >= open.from && t <= open.to - 2;
    const force = brawn(q.power);
    if (q.aim === "ward") {
      if (shield) return s.shelled ? weight * W.shell : 0;
      return wall * (fits ? weight * W.wardOpen * force : s.closing || s.foe.rush || s.d < s.near * 0.8 ? weight * W.ward : 0);
    }
    if (open) return fits ? weight * (q.aim === "punish" ? W.punish : W.open) * force * turn * bare * wall : 0;
    if (q.aim === "enter") return a.dive ? weight * wall * (W.dive + spec(me).character.style.melee) : s.d > s.far * 0.75 || a.assist ? weight * wall : 0;
    if (q.aim === "punish") return q.charged && m.brim > W.holdCharge * L.thrift ? weight * bare : 0;
    const spare = q.weapon === "main" && a.ammo?.mode === "each" && a.ammo.max >= 4 && me.ammo[q.slot]! <= 1 ? W.last : 1;
    const taste = greenShot ? W.greenMain : q.weapon === "main" ? W.mainFirst : !q.charged && this.full(me, BTN.shot) ? W.whileCharged : 1;
    return weight * taste * spare * turn * bare * wall * (s.foe.st === ST.dash || s.foe.st === ST.morph ? 1 - W.dashing * L.focus : 1);
  }

  private suits(me: Fighter, d: number): number {
    const [a, b] = spec(me).actions.main;
    if (!a?.use || !b?.use || me.modeLeft > 0) return me.mode;
    const middle = (a.use.at[0] + a.use.at[1] + b.use.at[0] + b.use.at[1]) / 4;
    return d > middle + 28 ? 1 : d < middle - 28 ? 0 : me.mode;
  }

  private chops(me: Fighter, s: Scene, open: Gap | null): Pick<Chop> {
    const L = this.skill;
    const out: Pick<Chop> = [];
    if (s.hot || s.surge || s.foe.out || s.foe.st === ST.down || this.leavesToMate(s) || !s.red || s.blind || Math.abs(s.foe.y - me.y) > 24 || this.full(me, BTN.melee) || (me.act && !routeOpen(me, "melee") && !burstOpen(me, "melee"))) return out;
    const W = this.wits.chop;
    const order = s.mate?.order ?? 0;
    const bold = spec(me).character.style.melee * (order === 1 ? 1.5 : order === 2 ? 0.3 : 1) * (me.burstLeft > 0 && me.burstType === 0 ? 1.8 : 1) * (0.7 + L.aggression * 0.3) * (1 + this.dry(me, "melee") * W.refill);
    const dashing = me.st === ST.dash || me.st === ST.dashEnd;
    const flying = me.st === ST.morph;
    if (flying && s.bow > this.wits.wing.nose) return out;
    for (const c of CHOPS[me.machine]!) {
      if (flying !== (c.key === "fly")) continue;
      if (dashing ? c.key === "n" || c.key === "f" : c.key === "d") continue;
      const rate = rushRate(me);
      const { track, approach, early, speed, stages } = c.to;
      if (s.d > track * rate * (burstOf(me)?.chase ?? 1) * 0.92) continue;
      const t = (runFor(c.to, s.d - approach, rate, clamp(len2(me.vx, me.vz), early, speed)) + stages[0]!.start) * s.read;
      const fits = open !== null && t <= open.to - 1 && t >= open.from;
      if (open && !fits) continue;
      out.push([c, bold * (fits ? W.open : s.seen ? (s.d < 42 ? W.near : W.seen) : W.free) * (s.foe.trap ? W.trap : 1) * (c.power / 200)]);
    }
    return out;
  }

  private tap(me: Fighter, x: X, y: Y, btn: number): number {
    const lift = btn === BTN.shot ? LIFT_SHOT : btn === BTN.melee ? LIFT_MELEE : 0;
    this.m.queue = [...many(me.input.btn & btn ? this.touch() : 0, to(x, y) | lift), ...many(this.touch(), to(x, y, btn))];
    return this.m.queue.shift()!;
  }

  private chop(me: Fighter, c: Chop): number {
    if (c.key === "fly") return this.tap(me, this.m.x, this.m.y, BTN.melee);
    return this.tap(me, c.x ? this.m.x || 1 : 0, c.y, BTN.melee);
  }

  private leverFor(q: Play): [X, Y] {
    const m = this.m;
    const side = m.x || (this.r() < 0.5 ? 1 : -1);
    if (q.lean) return q.lean === "side" ? [side, 0] : [0, q.lean === "fore" ? 1 : -1];
    const taken = (x: X, y: Y): boolean => q.def.lever?.[(x ? "side" : y > 0 ? "fore" : "back") as Lever] !== undefined;
    const ways: [X, Y][] = q.def.glide?.toward === "lever" ? (q.aim === "enter" ? [[side, 1], [0, 1]] : [[side, 0], [side, -1]]) : [[m.x, m.y]];
    return ways.find(([x, y]) => (x || y) && !taken(x, y)) ?? [0, 0];
  }

  private perform(me: Fighter, q: Play): number {
    const m = this.m;
    m.late = Math.round(lapse(this.skill.late, this.r()));
    if (q.charged) {
      m.held &= ~q.btn;
      m.brim = 0;
      m.keen = Math.round((this.wits.pick.keen + this.r() * this.wits.pick.keenMore) / Math.max(0.5, this.taste(q)) / (0.4 + 0.6 * this.skill.thrift));
      return this.pad();
    }
    const [x, y] = this.leverFor(q);
    const word = this.tap(me, x, y, q.btn);
    m.spray = this.burst(q.def);
    if (q.weapon === "main" && this.wants(me, "chargeShot")) m.held |= BTN.shot;
    return word;
  }

  private burst({ loop }: ActionDef): number {
    const W = this.wits.tempo;
    if (!loop) return 0;
    return loop.max ? loop.to + (loop.max - 2) * (loop.to - loop.from) + 2 : W.spray + Math.floor(this.r() * W.sprayMore);
  }

  private leavesToMate({ foe, mate }: Scene): boolean {
    return mate?.cutting === foe.slot && this.roll(`y${foe.slot}.${foe.since}`, this.skill.focus);
  }

  private chance(s: Scene): Gap | null {
    const { foe, gap } = s;
    if (!gap || this.leavesToMate(s)) return null;
    return this.roll(`p${foe.slot}.${foe.since}`, this.skill.punish * this.bent.open * (gap.soft ? 1 - foe.tank * this.wits.tempo.trust : 1)) ? gap : null;
  }

  private strike(w: Place, me: Fighter, s: Scene): number | undefined {
    const L = this.skill;
    const W = this.wits.tempo;
    const m = this.m;
    if (!this.clear(me) || me.st === ST.burst) return undefined;
    const spark = this.ignite(me, s);
    if (spark !== undefined) return spark;
    if (me.st === ST.land) return this.cutsLandingShort(w, me, s) ? this.fire(me) : undefined;
    if (me.st === ST.step && me.sf < W.plant) return undefined;
    const flying = me.st === ST.morph;
    if (m.next && !flying) return this.follow(me, s);
    const open = this.chance(s);
    if (!open && (m.wait > 0 || m.muse > 0 || (me.st === ST.dash && me.sf < W.launch) || (me.loading > 0 && this.roll(`l${w.frame >> 6}`, L.thrift)))) return undefined;
    m.muse = W.muse + Math.floor(this.r() * W.museMore);
    s.blind = blocked(w, me, s.foe);
    const { poke, blade } = open ? { poke: 1, blade: 1 } : this.bent;
    const bag: Pick<Play | Chop> = this.chops(me, s, open).map(([c, v]) => [c, v * blade]);
    for (const q of flying ? WINGS[me.machine]! : BOOK[me.machine]![me.mode]!) {
      const v = this.worth(w, me, q, s, open) * poke;
      if (v > 0) bag.push([q, v]);
    }
    if (!open && this.r() * W.eager > bag.reduce((n, [, v]) => n + v, 0)) return undefined;
    const pick = this.draw(bag);
    if (!pick) return undefined;
    m.wait = Math.round((open ? W.again : flying ? this.wits.wing.again : W.pause - W.pauseLess * L.aggression) + this.r() * W.pauseMore + L.noise * 60);
    if (!("id" in pick)) return this.chop(me, pick);
    if (flying) m.next = "";
    else this.plan(me, pick, s, open);
    return this.perform(me, pick);
  }

  private plan(me: Fighter, q: Play, s: Scene, open: Gap | null): void {
    const L = this.skill;
    const m = this.m;
    m.next = "";
    if (q.aim === "enter" && q.links.includes("melee")) m.next = "melee";
    else if (q.aim === "flee" && q.drops.length) m.next = q.drops[0]!;
    else if (this.r() < (open ? this.wits.tempo.linkOpen : s.seen ? this.wits.tempo.linkSeen : this.wits.tempo.link) * L.thrift) {
      const list = q.links.flatMap((id): Pick<string> => {
        const p = PLAYS.get(id);
        if (!p) return id === "melee" && open ? [[id, spec(me).character.style.melee * 3]] : [];
        return !p.charged && this.stocked(me, p) && (p.aim === "poke" || p.aim === "punish" || (p.aim === "enter" && open)) ? [[id, this.taste(p)]] : [];
      });
      m.next = this.draw(list) ?? "";
    }
  }

  private follow(me: Fighter, s: Scene): number | undefined {
    const m = this.m;
    if (m.next === "melee") {
      const c = CHOPS[me.machine]!.find((q) => q.key === (s.d > 40 ? "f" : "n"))!;
      if (me.act && !routeOpen(me, "melee")) return undefined;
      m.next = "";
      return s.red && !s.foe.out && s.d < c.to.track * 0.9 && !this.full(me, BTN.melee) ? this.chop(me, c) : undefined;
    }
    const q = PLAYS.get(m.next)!;
    if (me.act && !routeOpen(me, q.key)) return undefined;
    m.next = "";
    if (!this.stocked(me, q) || (s.mateInWay && shoots(q)) || !s.red || s.foe.out || s.foe.st === ST.down || (s.foe.st === ST.knock && arrival(q, s) > s.gap!.to) || s.d > q.far * 1.1 || (q.weapon === "main" && this.full(me, BTN.shot))) return undefined;
    return this.perform(me, q);
  }

  private cutsLandingShort(w: Place, me: Fighter, s: Scene): boolean {
    if (!this.full(me, BTN.shot) || !this.cuts(me)) return false;
    const open = this.chance(s);
    return s.hot || (open !== null && this.worth(w, me, chargeShotOf(me), s, open) > 0);
  }

  private cuts(me: Fighter): boolean {
    return cutOpen(me, spec(me).actions.chargeShot);
  }

  private fire(me: Fighter): number {
    return this.perform(me, chargeShotOf(me));
  }

  private ignite(me: Fighter, s: Scene): number | undefined {
    const L = this.skill;
    const m = this.m;
    if (me.st === ST.act || me.st === ST.land || me.st === ST.morph || !s.red || s.foe.out) return undefined;
    if (me.burstLeft > 0) {
      if (me.superUsed) return undefined;
      const q = PLAYS.get(spec(me).actions.super.id)!;
      const held = limp(s.foe) && !s.foe.hard ? firesAt(q.def) + SYSTEM.react.awe : 0;
      const ripe = q.aim === "setup" ? !s.hot && s.d >= q.near && s.d <= q.far : s.gap !== null && arrival(q, s) <= Math.max(held, s.gap.to + 6);
      return ripe && this.roll(`x${me.burstLeft >> 6}`, 0.5 * L.punish) ? to(0, 0, BTN.burst) : undefined;
    }
    if (s.own.ex < 50 || m.spark > 0) return undefined;
    const W = this.wits.burst;
    const low = me.hp < me.hpMax * W.low;
    const last = s.own.purse <= spec(me).cost;
    const spare = BURSTS[me.burstType]!.escapeAt < 100 && !(low && last);
    const p = s.own.ex >= 100 ? (low ? 1 : W.full) : spare || me.boost > SYSTEM.boostMax * W.dry ? 0 : W.half * L.thrift;
    if (this.r() >= p) return undefined;
    m.spark = 40;
    return to(0, 0, BTN.burst);
  }

  private finish(w: Place, me: Fighter, s: Scene, seen: Sight): number {
    const L = this.skill;
    const m = this.m;
    const a = me.act!;
    const q = PLAYS.get(a.id);
    const ray = a.spawns?.[0]?.shot.kind === "laser" ? a.spawns[0] : undefined;
    const wide = ray !== undefined && me.af > ray.at + s.d / ray.shot.speed + L.react[1] + (ray.shot.bend ? 26 : 10) && (s.foe.out > 0 || s.foe.st < ST.stagger);
    const lean: X = ray?.shot.bend && me.af > ray.at ? this.sweep(me, s) : 0;
    const stay = a.counter && spec(me).counterShot ? (s.d > this.wits.dodge.stomp ? to(0, 1) : to(m.x || 1, 0)) : to(lean, 0);
    if (!q || a.noDash || (a.loop && m.spray > 0)) return stay;
    if (!this.clear(me) || awaitsPress(me)) return stay;
    if (a.blow && me.mHits > 0) {
      if (me.mHits < (a.blow.hits ?? 1) && me.af < a.blow.start + a.blow.active) return stay;
      const more = this.chain(me, s, seen);
      if (more !== undefined) return more;
    }
    const link = this.link(w, me, s, seen);
    if (link !== undefined) return link;
    if (m.next) return this.follow(me, s) ?? stay;
    const open = s.gap && !s.gap.soft ? s.gap : null;
    const chain = burstOpen(me, "main");
    const pounce = burstOpen(me, "melee");
    const low = me.boost < this.reserve(me) && !me.grounded;
    const early = open || chain || pounce || low || this.full(me, BTN.shot) ? 0 : q.early;
    if (me.af + this.taps(me) <= q.spent - early + m.late && !wide) return stay;
    if (a.dive && me.grounded && !s.gap && me.boost < SYSTEM.boostMax * this.wits.settle.rest) return stay;
    if (!this.roll(`f${w.frame - me.af}`, this.wits.tempo.cut + (1 - this.wits.tempo.cut) * L.thrift)) return stay;
    if (me.af <= q.spent + m.late && !wide && (open || chain || pounce || low)) return stay;
    if (this.full(me, BTN.shot) && this.cuts(me) && s.red && !s.foe.out && !s.mateInWay && (s.gap || (spec(me).actions.chargeShot.total < 70 && this.roll(`c${w.frame - me.af}`, 0.4)))) return this.fire(me);
    if (open || chain || pounce) {
      s.blind = blocked(w, me, s.foe);
      const bag: Pick<Play | Chop> = pounce ? this.chops(me, s, open) : [];
      if (open || chain) for (const p of BOOK[me.machine]![me.mode]!) {
        const v = p.charged ? 0 : this.worth(w, me, p, s, open);
        if (v > 0) bag.push([p, v]);
      }
      const p = open || this.r() * this.wits.tempo.eager < bag.reduce((n, [, v]) => n + v, 0) ? this.draw(bag) : undefined;
      if (p) return "id" in p ? this.perform(me, p) : this.chop(me, p);
    }
    if (low) {
      const drop = q.drops.map((id) => PLAYS.get(id)!).find((p) => this.stocked(me, p) && routeOpen(me, p.key));
      m.sink = true;
      m.trick = "drop";
      return drop && !this.full(me, BTN.shot) ? this.perform(me, drop) : stay;
    }
    if (me.boost < dashCost(me) * 1.1) return stay;
    this.head(w, me, s, seen);
    return this.dash(me);
  }

  private sweep(me: Fighter, { foe, own: { ray } }: Scene): X {
    const [dx, dz] = [foe.x - me.x, foe.z - me.z];
    return (ray ? (dx - ray.x) * cos(ray.yaw) - (dz - ray.z) * sin(ray.yaw) : dz * foe.vx - dx * foe.vz) > 0 ? -1 : 1;
  }

  private calm(me: Fighter, seen: Sight): number {
    const W = this.wits.combo;
    const other = seen.foes.find((f) => f.slot !== aimedAt(me));
    if (!other || other.out || other.st === ST.dead || (other.st >= ST.stagger && other.st <= ST.getUp)) return W.alone;
    const d = len2(other.x - me.x, other.z - me.z);
    if (d > other.lock + 20) return W.away;
    return (other.target === me.slot ? W.aimed : W.unseen) + d * W.perMeter;
  }

  private take(me: Fighter, q: Way): number {
    const m = this.m;
    if (q.fork) return this.branch(me, q.fork);
    const [side, y] = LEVER[q.turn ?? "n"];
    const x: X = side ? m.x || 1 : 0;
    if (!q.step) return this.tap(me, x, y, BTN.melee);
    m.queue = [...this.step(me, m.x || 1, 0, this.touch()), ...many(this.touch(), to(x, y, BTN.melee))];
    return m.queue.shift()!;
  }

  private branch(me: Fighter, b: Fork): number {
    if (!isMelee(b.to)) this.m.spray = this.burst(b.to);
    return this.tap(me, b.lever === "side" ? this.m.x || 1 : 0, b.lever === "fore" ? 1 : b.lever === "back" ? -1 : 0, BUTTONS[b.press]);
  }

  private link(w: Place, me: Fighter, s: Scene, seen: Sight): number | undefined {
    const L = this.skill;
    for (const b of forksNow(me)) {
      const landed = (b.when ?? "hit") === "hit";
      if (landed && !me.mHits) continue;
      const key = `k${b.to.id}.${w.frame - me.af}`;
      if (landed) {
        const { wound } = this.m;
        if (!wound || !this.roll(key, 0.5 + 0.5 * L.thrift)) continue;
        const calm = this.calm(me, seen);
        if (prospect(me.machine, me.mode, me.burstLeft > 0, b.key, 0, land(strokeOf(b.to), wound, calm), calm, me.boost) > 0) return this.branch(me, b);
        continue;
      }
      if (isMelee(b.to)) continue;
      const v = this.worth(w, me, PLAYS.get(b.to.id)!, s, s.gap, true);
      if (v > 0 && this.roll(key, Math.min(0.95, v / 4))) return this.branch(me, b);
    }
    return undefined;
  }

  private chain(me: Fighter, s: Scene, seen: Sight): number | undefined {
    const L = this.skill;
    const { wound } = this.m;
    if (!wound || wound.hp <= 0) return undefined;
    const calm = this.calm(me, seen);
    const hope = (key: string, stage: number, stroke: Stroke, boost: number): number => prospect(me.machine, me.mode, me.burstLeft > 0, key, stage, land(stroke, wound, calm), calm, boost);
    const bag: Pick<() => number> = [];
    const untilFinish = me.mk ? Math.max(0, beat(me).past - me.af) : 0;
    const shotReleasesCharge = this.full(me, BTN.shot);
    const forkButtons = forksNow(me).map((b) => BUTTONS[b.press]);
    for (const q of waysFrom(me.machine, me.mode, me.burstLeft > 0, moveKey(me), me.mStage, me.boost)) if (!shotReleasesCharge || q.fork?.press !== "main") bag.push([() => this.take(me, q), hope(q.key, q.stage, q.stroke, q.boost)]);
    const turns = turnsFrom(me.machine, me.mode, moveKey(me), me.mStage);
    const flungAway = flungAwayAt(me);
    for (const q of BOOK[me.machine]![me.mode]!) {
      if (!q.charged && (forkButtons.includes(q.btn) || (shotReleasesCharge && q.btn === BTN.shot))) continue;
      if (q.power <= 0 || q.aim === "setup" || !catchesUp(q.def, flungAway) || !this.stocked(me, q) || s.d < q.near * 0.5 || (q.key === "melee.b" && !turns.includes("b")) || (q.charged ? q.btn !== BTN.shot || !this.full(me, q.btn) || !this.cuts(me) : !routeOpen(me, q.key) && (!untilFinish || !routeLive(me, q.key)))) continue;
      const open = q.charged || routeOpen(me, q.key);
      bag.push([() => (open ? this.perform(me, q) : NEUTRAL), hope(q.key, 0, open ? strokeOf(q.def) : later(strokeOf(q.def), untilFinish), me.boost)]);
    }
    const top = bag.reduce((n, [, v]) => Math.max(n, v), 0);
    const loose = this.wits.combo.loose + 80 * (1 - L.thrift);
    const pick = this.draw(bag.map(([go, v]): [() => number, number] => [go, Math.max(0, v - top + loose)]), untilFinish ? this.odds(`q${me.mStage}.${me.mk}.${wound.taken}`) : undefined);
    return top > 0 && pick ? pick() : undefined;
  }

  private slash(w: Place, me: Fighter, s: Scene, seen: Sight): number {
    const L = this.skill;
    const m = this.m;
    const now = stageOf(me);
    if (!now || awaitsPress(me) || fixed(me) || !this.clear(me)) return NEUTRAL;
    const { wound } = m;
    const { link, past } = beat(me);
    if (!me.mHits || !wound) {
      if (me.af < past + m.late || !this.roll(`w${w.frame - me.af}`, this.wits.combo.whiff * L.thrift)) return NEUTRAL;
      const slip = BOOK[me.machine]![me.mode]!.find((q) => q.def.glide?.toward === "lever" && !q.lean && this.stocked(me, q) && routeOpen(me, q.key) && me.boost > (q.def.cost ?? 0));
      m.y = slip ? 0 : -1;
      if (slip) return this.perform(me, slip);
      return me.boost < dashCost(me) ? NEUTRAL : this.dash(me);
    }
    if (me.af < link || (me.mHits < (now.hits ?? 1) && me.af < past)) return NEUTRAL;
    const d = meleeOf(me)!;
    if (d.auto && me.mStage + 1 < d.stages.length) return NEUTRAL;
    const more = this.chain(me, s, seen);
    if (more !== undefined) return more;
    if (me.boost < dashCost(me) * 1.2 || !this.roll(`l${w.frame - me.af}`, 0.4 + 0.6 * L.thrift)) return NEUTRAL;
    m.y = s.d < s.near ? -1 : 0;
    return routeOpen(me, "jump") && this.r() < this.wits.combo.jump ? this.leap() : this.dash(me);
  }

  private reserve(me: Fighter): number {
    return dashCost(me) * (this.wits.walk.keep + this.skill.thrift * this.wits.walk.keepMore);
  }

  private head(w: Place, me: Fighter, s: Scene, seen: Sight): void {
    const L = this.skill;
    const W = this.wits.way;
    const m = this.m;
    const b = compass(me, s.foe);
    const { ahead } = this.wits.walk;
    const fx = s.foe.x + s.foe.vx * ahead;
    const fz = s.foe.z + s.foe.vz * ahead;
    const flying = me.st === ST.morph;
    const leg = flying ? this.wits.wing.look : 46;
    const gun = flying && !s.hot ? WINGS[me.machine]!.find((q) => q.weapon === "main") : undefined;
    let best = -1e9;
    let way = WAYS[0]!;
    for (const [x, y] of WAYS) {
      const l = len2(x, y);
      const nx = me.x + ((b.fx * y + b.rx * x) / l) * leg;
      const nz = me.z + ((b.fz * y + b.rz * x) / l) * leg;
      const d = len2(fx - nx, fz - nz);
      let v = (x ? W.side : 0) + (x && x === m.x ? W.same : 0) + this.r() * (W.chance + L.noise);
      if (flying) {
        const yaw = atan2(nx - me.x, nz - me.z);
        if (gun && Math.abs(wrap(atan2(fx - me.x, fz - me.z) - yaw)) < gun.nose) v += this.wits.wing.bow;
        v -= Math.abs(wrap(yaw - seen.own.yaw)) * this.wits.wing.helm;
      }
      v -= Math.max(0, s.near - d) / W.near + Math.max(0, d - s.far) / W.far;
      v += this.room(w, me, seen, nx, nz);
      for (const t of seen.threats) if (t.kind === "pulse" && t.past > 0) v -= Math.max(0, t.r - len2(nx - t.x, nz - t.z)) / W.near;
      if (s.mate && up(s.mate)) {
        const q = len2(s.mate.x - nx, s.mate.z - nz);
        v -= Math.max(0, W.apart - q) / 24 + Math.max(0, q - spec(me).lock) / 60;
      }
      for (const f of seen.foes) if (f !== s.foe && !f.out) v -= Math.max(0, W.other - len2(f.x - nx, f.z - nz)) / 24;
      const hidden = segmentHit(w.stage, nx, me.y + 12, nz, fx, s.foe.y + 9, fz) >= 0;
      if (hidden) v += me.boost < this.reserve(me) * 1.6 ? W.hide * L.thrift : -W.sight;
      if (v <= best) continue;
      best = v;
      way = [x, y];
    }
    [m.x, m.y] = way;
  }

  private move(w: Place, me: Fighter, s: Scene, seen: Sight): number {
    const L = this.skill;
    const m = this.m;
    const style = spec(me).character.style;
    if (me.st === ST.ground || (me.st === ST.land && me.sd - me.sf <= this.wits.walk.bufferLanding)) {
      m.sink = false;
      m.trick = "";
      if (m.rest === 0 && this.r() < 0.05 + L.noise * 0.75) m.rest = Math.floor(6 + L.noise * 60 * this.r());
      if (m.rest > 0) return this.pad();
      m.trips = this.wits.walk.trips + Math.floor(this.r() * this.wits.walk.tripsMore);
      this.head(w, me, s, seen);
      if (this.wings(me, s)) return this.fly(me, s);
      if (this.r() < this.wits.walk.stepOffLanding) return this.skip(me);
      if (this.r() >= style.high) return this.dash(me);
      m.queue = [...many(me.input.btn & BTN.jump ? 1 : 0, this.pad()), ...many(12 + Math.floor(this.r() * 16), this.pad(BTN.jump))];
      return m.queue.shift()!;
    }
    if (me.st === ST.step && me.sf >= m.cutStepAt && this.clear(me) && me.boost > 0) {
      const landing = m.sink || me.boost < this.reserve(me);
      return landing || this.r() < this.wits.walk.hopOutOfStep ? this.hopOutOfStep(me, landing) : this.dash(me);
    }
    const afloat = me.st === ST.rise || me.st === ST.fall || me.st === ST.dashEnd || me.st === ST.stepEnd || me.st === ST.slide;
    if (me.st !== ST.dash && !afloat) return this.pad();
    if (!m.sink && (me.boost < this.reserve(me) || (me.boost < SYSTEM.boostMax * this.wits.walk.calm * this.bent.sink && this.safe(seen, me)) || (m.trips <= 0 && !s.hot && (me.st !== ST.dash || m.leg <= 1)))) m.sink = true;
    if (m.sink) return this.settle(w, me, s, seen);
    if (me.act?.loop && m.spray > 0) return this.pad();
    const shot = me.act && PLAYS.get(me.act.id);
    if (shot?.early && me.af + this.taps(me) <= shot.spent - shot.early) return this.pad();
    const W = this.wits.walk;
    if (me.st === ST.dash) {
      if (--m.leg > 0) return this.pad();
      this.head(w, me, s, seen);
      if (this.wings(me, s)) return this.fly(me, s);
      if (me.sf < SYSTEM.move.dashMin) return this.dash(me);
      const way = this.draw([["on", W.on], ["leap", style.hop * W.leap * this.bent.float], ["glide", W.glide * this.bent.float], ["skip", W.skip]]);
      return way === "leap" ? this.leap() : way === "glide" ? this.release() : way === "skip" ? this.skip(me) : this.dash(me);
    }
    if (m.float > 0) {
      m.float--;
      return this.drop(w, me);
    }
    this.head(w, me, s, seen);
    return this.wings(me, s) ? this.fly(me, s) : this.r() < W.hopStep * this.bent.float ? this.skip(me) : this.dash(me);
  }

  private skip(me: Fighter): number {
    this.hang();
    this.m.queue = this.step(me, this.m.x || 1, 0);
    return this.m.queue.shift()!;
  }

  private wings(me: Fighter, s: Scene): boolean {
    const q = spec(me).morph;
    const W = this.wits.wing;
    if (!q || !this.clear(me) || (me.act && !routeOpen(me, "morph")) || me.boost < q.cost + q.drain * W.least) return false;
    return this.r() < (spec(me).character.style.fly ?? 0) * (s.d > s.far ? W.far : s.d < s.near ? W.near : 1) * (s.hot ? W.hot : 1);
  }

  private fly(me: Fighter, s: Scene): number {
    const m = this.m;
    const W = this.wits.wing;
    if (m.x === 0 && me.input.downAge <= SYSTEM.input.guardWindow + 4) m.x = this.r() < 0.5 ? 1 : -1;
    const up = to(0, 0, BTN.jump) | STEP;
    const on = to(m.x, m.y, BTN.jump) | STEP;
    m.leg = W.leg;
    m.stay = W.stay + Math.floor(this.r() * W.stayMore);
    m.high = me.y + this.r() * (s.d > s.far ? W.rise : W.riseNear);
    m.wait = Math.min(m.wait, W.first);
    m.next = "";
    m.queue = [...many(this.touch(), up), ...many(this.touch(), on), ...many(this.touch(), up), on];
    return m.queue.shift()!;
  }

  private soar(w: Place, me: Fighter, s: Scene, seen: Sight): number {
    const L = this.skill;
    const { wing: W, dodge } = this.wits;
    const m = this.m;
    m.stay--;
    const due = seen.threats.find((t) => {
      if (t.target !== me.slot || t.kind === "mine" || t.kind === "rush" || t.kind === "gun") return false;
      const p = miss(t, me);
      return p.at >= this.latest(t) && p.at < dodge.due && p.off < dodge.off && this.roll(`s${t.by}.${t.source}.${t.since}`, L.step);
    });
    if (due && m.leg > 0) {
      m.x = m.x || this.aside(w, me, seen, due.x - me.x, due.z - me.z);
      m.y = 0;
    } else if (--m.leg <= 0) {
      this.head(w, me, s, seen);
      m.leg = W.leg + Math.floor(this.r() * W.legMore);
    }
    if (me.sf > SYSTEM.morph.least && (me.boost < this.reserve(me) || (m.stay <= 0 && !due))) {
      m.queue = many(SYSTEM.morph.still, NEUTRAL);
      return NEUTRAL;
    }
    return this.pad(me.y < m.high ? BTN.jump : 0);
  }

  private safe(seen: Sight, me: Fighter): boolean {
    const idle = this.wits.settle.idle;
    const harmless = (f: Foe): boolean => f.out > 0 || f.st === ST.down || f.st === ST.knock || (f.left > idle && (f.st === ST.land || (f.st === ST.act && !f.rush))) || (f.target !== me.slot && !f.rush && len2(f.x - me.x, f.z - me.z) > 70);
    return this.skill.thrift > 0.6 && seen.foes.every(harmless) && !pressed(seen, me.slot, me.x, me.z);
  }

  private settle(w: Place, me: Fighter, s: Scene, seen: Sight): number {
    const L = this.skill;
    const W = this.wits.settle;
    const m = this.m;
    const { skip, crawler, character } = spec(me);
    const crawling = crawler && me.grounded === 1;
    const tide = skip && BOOK[me.machine]![me.mode]!.find((p) => p.worn === "pool");
    const afloat = s.own.shots.some((id) => PLAYS.get(id)?.worn === "pool");
    if (skip && me.skips !== m.skips) {
      m.skips = me.skips;
      m.trick = "";
      this.head(w, me, s, seen);
    }
    if (skip && s.hot && this.clear(me) && !me.act) {
      const q = BOOK[me.machine]![me.mode]!.find((p) => p.aim === "flee" && !p.def.cost && this.stocked(me, p));
      if (q) return this.perform(me, q);
    }
    if (!m.trick) {
      const bag: Pick<string> = [["drop", W.drop + W.dropMore * (1 - L.thrift)]];
      if (!crawling && !s.foe.out && s.red) {
        for (const q of this.full(me, BTN.shot) ? [] : BOOK[me.machine]![me.mode]!) {
          if (q.def.move !== "stop" || (s.mateInWay && shoots(q)) || !q.drops.length || q.charged || q.aim === "cover" || q.aim === "aid" || !this.stocked(me, q) || s.d < q.near * 0.6 || s.d > q.far * 1.15) continue;
          if ((q.def.face === "keep" && s.bow > SYSTEM.lock.sideArc) || q.def.mode?.toggle || (q.def.assist && s.own.crew) || (q.def.cost ?? 0) * 1.1 > me.boost || !q.drops.some((id) => this.stocked(me, PLAYS.get(id)!))) continue;
          bag.push([q.id, W.shot * L.thrift]);
        }
        const leap = BOOK[me.machine]![me.mode]!.find((q) => q.def.dive && !s.surge && s.d < q.far * W.diveFar && me.boost > (q.def.cost ?? 0) * 1.1);
        if (leap) bag.push([leap.id, W.dive * character.style.melee * L.thrift]);
      }
      if (tide && !afloat && !me.grounded && s.seen && this.stocked(me, tide)) bag.push([tide.id, W.pool * L.thrift]);
      if (me.boost > SYSTEM.boost.step * 1.2) bag.push(["step", W.step * L.thrift]);
      if (me.st === ST.dash && me.boost > 900) bag.push(["leap", character.style.hop * W.leap * L.thrift]);
      m.trick = this.draw(bag) ?? "drop";
    }
    if (m.trick === "step") {
      m.trick = "drop";
      m.queue = this.step(me, m.x || 1, 0);
      return m.queue.shift()!;
    }
    if (m.trick === "leap" && me.st === ST.dash) {
      if (me.sf < SYSTEM.move.dashMin) return this.pad();
      m.trick = "drop";
      return this.leap();
    }
    const q = PLAYS.get(m.trick);
    if (q && this.clear(me) && !me.act) {
      m.trick = "drop";
      m.next = q.drops.find((id) => this.stocked(me, PLAYS.get(id)!)) ?? "";
      return this.perform(me, q);
    }
    if (skip) return (afloat ? this.safe(seen, me) : s.hot || (s.seen && (me.boost <= 0 || s.d < W.skim))) ? this.pad() : NEUTRAL;
    return me.st === ST.dash ? NEUTRAL : this.drop(w, me);
  }

  private drop(w: Place, me: Fighter): number {
    return this.roll(`n${w.frame - me.sf}`, this.wits.walk.slack) ? NEUTRAL : to(this.m.x, 0);
  }
}
