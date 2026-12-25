import { ALERT, GOLD, type Mark } from "#/lettering/index.ts";
import { len3 } from "#/math.ts";
import {
  ST,
  aimedAt,
  alive,
  bySlot,
  facingError,
  fixed,
  isReacting,
  lockState,
  rouseIn,
  stageTiming,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { SYSTEM, swarms } from "#/tuning/index.ts";
import {
  AHEAD,
  cuts,
  flies,
  muzzlesOf,
  rams,
  roadOf,
  rolls,
  shoots,
  sweeps,
  type Road,
} from "./foresee.ts";

export interface Threat {
  kind: Mark | "lock";
  x: number;
  z: number;
  y: number;
  due: number;
  near: number;
  key: string;
  by: number;
  wait?: true;
  mute?: true;
  turn: number;
}

const DODGE = 3;
const BREW = 12;
const STRAY = 40;
const NEAR = 160;
const CREEP = 0.1;
export const AGAIN = "+";
const RANK = ["melee", "laser", "missile", "shot", "mine", "lock"];

export const hueOf = (t: Threat): string => (t.wait || t.kind === "lock" ? GOLD : ALERT);
const weigh = (t: Threat): number => (t.wait ? RANK.length - 1.5 : RANK.indexOf(t.kind));
export const worst = (list: readonly Threat[]): Threat[] =>
  list.toSorted((a, z) => weigh(a) - weigh(z) || a.due - z.due);

const spanOf = (f: Fighter): number =>
  f.meleeKey ? (f.meleePhase ? stageTiming(f).end : f.moveFrame) : (f.action?.total ?? 0);

export const beatOf = (t: Threat): number =>
  t.wait ? 0 : 0.5 + 0.5 * Math.cos(9 * Math.log(t.due + 5));

export function boundFor(f: Fighter): number {
  if (f.grip || f.yellowLock) return Infinity;
  const left = f.stateLength - f.stateFrame + f.hitstop;
  switch (f.state) {
    case ST.stagger:
    case ST.stun:
    case ST.recoil:
    case ST.land:
    case ST.burst:
    case ST.getUp:
    case ST.guard:
    case ST.guardHit:
      return left;
    case ST.knock:
      return rouseIn(f) + f.hitstop;
    case ST.down:
      return SYSTEM.react.downMin - f.stateFrame;
    case ST.ukemi:
      return SYSTEM.react.ukemi.lock - f.stateFrame;
    case ST.act:
      return fixed(f) || f.boost <= 0 ? spanOf(f) - f.moveFrame + f.hitstop : f.hitstop;
    default:
      return f.hitstop;
  }
}

export function threatsTo(w: World, me: Fighter): Threat[] {
  if (!alive(me) || w.over) return [];
  const [go, halt] = [roadOf(w, me), roadOf(w, me, true)];
  const bound = boundFor(me);
  const out = new Map<string, Threat>();
  const tell = (
    kind: Threat["kind"],
    at: { x: number; y: number; z: number },
    find: (road: Road) => number,
    key: string,
    by: number,
    { brew = 0, mute = false } = {},
  ): void => {
    let due = find(go);
    const wait = due === Infinity;
    if (wait) due = find(halt);
    if (due > AHEAD || due < me.invincibleLeft) return;
    const held = me.state === ST.guard && facingError(me, at.x, at.z) <= SYSTEM.react.guardArc;
    if (!held && due < bound + DODGE) return;
    const t: Threat = {
      kind,
      x: at.x,
      y: at.y,
      z: at.z,
      due,
      near: 1 - due / AHEAD,
      key,
      by,
      turn: 0,
      ...((wait || brew > BREW) && { wait: true }),
      ...(mute && { mute: true }),
    };
    const was = out.get(key);
    const [first] = was ? worst([was, t]) : [t];
    if (was && !(was.mute && mute)) delete first!.mute;
    out.set(key, first!);
  };
  const ways = new Map<number, Road>();
  const wayOf = (slot: number): Road => {
    const mark = bySlot(w, slot);
    if (!mark) return go;
    if (!ways.has(slot)) ways.set(slot, roadOf(w, mark));
    return ways.get(slot)!;
  };
  const lured = w.shots.some((s) => s.spec.lure && s.owner === me.slot && !s.dead);
  for (const s of w.shots) {
    const d = s.spec;
    if (
      s.team === me.team ||
      s.dead ||
      (d.kind === "wall" && !d.dmg) ||
      d.kind === "fog" ||
      d.kind === "pool" ||
      d.kind === "drone"
    )
      continue;
    if (d.kind === "mine") {
      if (len3(s.x - me.x, s.y - me.y, s.z - me.z) < STRAY)
        tell(
          "mine",
          s,
          (road) =>
            road === go
              ? flies(w, s, road, Math.max(0, SYSTEM.shot.mine.arm - s.age), 0.3)
              : Infinity,
          `m${s.id}`,
          -1,
          { mute: true },
        );
      continue;
    }
    if (d.kind === "wall") {
      tell("shot", s, (road) => rolls(s, road), `s${s.owner}${s.source}`, s.owner, {
        mute: s.target !== me.slot,
      });
      continue;
    }
    const mine = s.target === me.slot;
    if (lured && s.tracking && mine) continue;
    const key = `s${s.owner}${s.source}${d.phases?.some((p) => p.seek && s.age >= p.from) ? AGAIN : ""}`;
    if (d.kind === "laser") {
      tell(
        "laser",
        s,
        (road) =>
          mine
            ? sweeps(w, s, road)
            : road === go
              ? sweeps(w, s, road, 0.2, wayOf(s.target))
              : Infinity,
        key,
        s.owner,
        { mute: !mine },
      );
      continue;
    }
    const kind = swarms(d) ? "missile" : "shot";
    if (mine) tell(kind, s, (road) => flies(w, s, road), key, s.owner);
    else if (len3(s.x - me.x, s.y - me.y, s.z - me.z) < NEAR)
      tell(
        kind,
        s,
        (road) => (road === go ? flies(w, s, road, 0, 0.2, wayOf(s.target)) : Infinity),
        key,
        s.owner,
        { mute: true },
      );
  }
  for (const q of w.assists) {
    if (q.team !== me.team && q.target === me.slot && q.state !== "go" && q.spec.style === "rush")
      tell("melee", q, (road) => rams(q, road), `a${q.id}`, q.owner);
  }
  for (const f of w.fighters) {
    if (f.team === me.team || !alive(f)) continue;
    const aimed = aimedAt(f) === me.slot;
    for (const m of muzzlesOf(w, f))
      if (aimed || (m.shot.grow && m.shot.speed < CREEP))
        tell(
          m.shot.kind === "laser" ? "laser" : swarms(m.shot) ? "missile" : "shot",
          m,
          (road) => shoots(w, m, road),
          `s${f.slot}${m.source}`,
          f.slot,
          { brew: m.wait, mute: !aimed || (m.apart && m.wait > BREW) },
        );
    if (!aimed) continue;
    if (f.meleeKey || f.action) tell("melee", f, (road) => cuts(w, f, road), `b${f.slot}`, f.slot);
    if (lockState(w, f).red && !out.has(`b${f.slot}`))
      out.set(`k${f.slot}`, {
        kind: "lock",
        x: f.x,
        y: f.y,
        z: f.z,
        due: Infinity,
        near: 0,
        key: `k${f.slot}`,
        by: f.slot,
        turn: 0,
      });
  }
  return [...out.values()];
}

const BURN = 12;
const SPAN = 8;
const VOLLEY = 36;

export class Lookout {
  private kept = new Map<string, { t: Threat; at: number; red: number }>();
  private readonly turns = new Map<string, { from: number; last: number }>();

  private count(w: World): void {
    const mark = (key: string, since: "from" | "last"): void => {
      const was = this.turns.get(key);
      const same = was && w.frame >= was[since] && w.frame - was[since] < VOLLEY;
      this.turns.set(key, { from: same ? was.from : w.frame, last: w.frame });
    };
    for (const e of w.events)
      if (e.t === "charge" || e.t === "super")
        for (const key of [`s${e.a}${e.s}`, `b${e.a}`]) mark(key, "from");
    for (const f of w.fighters)
      if (f.action)
        for (const key of [`s${f.slot}${f.action.id}`, `b${f.slot}`])
          if (this.turns.has(key)) this.turns.get(key)!.last = w.frame;
    for (const s of w.shots) if (s.age <= 1) mark(`s${s.owner}${s.source}`, "last");
  }

  list(w: World, me: Fighter): Threat[] {
    const { kept } = this;
    this.count(w);
    if (isReacting(me) || w.events.some((e) => e.a === me.slot && (e.t === "cut" || e.t === "hit")))
      kept.clear();
    const seen = threatsTo(w, me);
    const bound = boundFor(me);
    for (const t of seen) {
      t.turn = this.turns.get(t.key.replace(AGAIN, ""))?.from ?? 0;
      const red = t.wait ? (kept.get(t.key)?.red ?? -BURN) : w.frame;
      if (w.frame - red < BURN) delete t.wait;
      kept.set(t.key, { t, at: w.frame, red });
    }
    for (const [key, { t, at }] of kept) {
      const gone = w.frame - at;
      if (gone < 0 || gone > SPAN || t.due - gone < bound + DODGE) kept.delete(key);
      else if (gone && t.kind !== "lock") seen.push({ ...t, due: t.due - gone });
    }
    return seen;
  }
}
