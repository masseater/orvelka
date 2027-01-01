import {
  ALERT,
  GOLD,
  INK,
  LOCK,
  NEAR,
  RELOAD,
  SALT,
  STATES,
  alpha,
  badge,
  trace,
  type Brush,
  type State,
} from "#/lettering/index.ts";
import { nameOf } from "#/names.ts";
import {
  alive,
  holdsOut,
  lockState,
  rushLimit,
  segmentHit,
  spec,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { beatOf, hueOf, worst, type Threat } from "#/threats/index.ts";
import { SYSTEM, windup } from "#/tuning/index.ts";
import { Ahead } from "./ahead.ts";
import { MATE, eaves, porch, roster, token } from "./forces.ts";
import { FOOT } from "./hull.ts";
import { arcade, cap, type Caps } from "./keys.ts";
import { RACK } from "./rack.ts";
import type { Scene } from "./scene.ts";
import { SEAT, isSeat, seat } from "./seat.ts";
import type { Box } from "./slate.ts";
import { LINGER, Tally } from "./tally.ts";
import { vigour } from "./vigour.ts";

interface Spot {
  x: number;
  y: number;
  front: boolean;
}

const RIM: readonly (readonly [number, number, number])[] = [
  [0, 0, -0.35],
  [45, 0.29, -0.29],
  [90, 0.43, 0],
  [115, 0.4, 0.1],
  [140, 0.2, 0.24],
  [160, 0.12, 0.27],
  [180, 0, 0.27],
];
const EAVE = 160;
const SPLIT = Math.cos(0.4);
const NAME = { size: 24, line: 28, seat: 36, rise: 9 } as const;
const PLAYER = 18;
const LIFE = { wide: 124, tall: 8 } as const;
const TOTAL = 46;
const CORNER = { tall: 440, wide: 640 } as const;
const COLUMN = 96;
const LEAD = 28;
const PORCH = { wide: 216, top: 60, foot: 146 } as const;
const RING = { thin: [12, 6], bold: [18, 11] } as const;

interface Sign {
  seat: string;
  lines: readonly string[];
}

type Hold = "red" | "far" | "free";
export interface Sight {
  x: number;
  y: number;
  color: string;
  align: "left" | "right" | "center";
}
export interface Seen {
  ring: (Sight & { hold: Hold }) | null;
  alarm: (Sight & { coming: boolean }) | null;
}
const HOLDS: Record<Hold, { color: string; half: number; turns: readonly number[] }> = {
  red: { color: ALERT, half: 0.86, turns: [0, 2] },
  far: { color: NEAR, half: 0.6, turns: [1, 3] },
  free: { color: GOLD, half: 0.42, turns: [0.5, 1.5, 2.5, 3.5] },
};
const TOUCH = 1.1;
const ASIDE = 48;

function around(bearing: number, vw: number, vh: number): [number, number] {
  const turn = Math.atan2(Math.sin(bearing), Math.cos(bearing));
  const deg = (Math.abs(turn) * 180) / Math.PI;
  const i = Math.max(
    1,
    RIM.findIndex((q) => q[0] >= deg),
  );
  const [a, z] = [RIM[i - 1]!, RIM[i]!];
  const k = (deg - a[0]) / (z[0] - a[0]);
  const x = vw / 2 - Math.sign(turn) * vw * (a[1] + (z[1] - a[1]) * k);
  const y = vh / 2 + vh * (a[2] + (z[2] - a[2]) * k);
  const low = Math.min(1, Math.max(0, (y - vh + CORNER.tall) / 80));
  const clear = Math.min(vw - CORNER.wide, Math.max(CORNER.wide, x));
  return [x + (clear - x) * low, y];
}

export class Sights {
  private readonly b: Brush;
  private frames = 0;
  private lockAge = 0;
  private last = -1;
  private readonly tally = new Tally();
  private column = { x: 0, y: 0, left: false, top: 0, own: SALT };
  private readonly notch = new Map<number, [number, number]>();
  private readonly signs: Box[] = [];
  private readonly ahead: Ahead;
  covered = false;
  crossed = false;
  timed = false;
  dry = false;
  told: readonly Box[] = [];
  readonly seen: Seen = { ring: null, alarm: null };
  caps: Caps = arcade;

  constructor(b: Brush) {
    this.b = b;
    this.ahead = new Ahead(b);
  }

  tick(w: World, me: Fighter): void {
    this.frames++;
    this.lockAge++;
    this.tally.tick(w, me);
    if (me.target !== this.last) {
      this.last = me.target;
      this.lockAge = 0;
    }
  }

  draw(
    w: World,
    view: Scene,
    index: number,
    me: Fighter,
    side: (team: number) => string,
    names: Record<number, string>,
    threats: readonly Threat[],
    vw: number,
    vh: number,
    rack: number,
  ): void {
    const spot = (f: Fighter, up: number): Spot => {
      const { at } = view.actors.find((q) => q.slot === f.slot)!;
      const p = view.project(index, at.x, at.y + up, at.z);
      return { x: (p.x * 0.5 + 0.5) * vw, y: (0.5 - p.y * 0.5) * vh, front: p.front };
    };
    const { heading } = view.viewers[index]!.follow;
    const foes = w.fighters.filter((f) => f.team !== me.team);
    const seen = foes
      .filter(alive)
      .map((f) => spot(f, 9))
      .filter((p) => p.front);
    this.covered = seen.some((p) => p.x > vw - 440 && p.x < vw + 40 && p.y > vh - rack - 90);
    this.crossed = seen.some((p) => Math.abs(p.x - vw / 2) < 260 && p.y > vh - 340);
    this.timed = seen.some((p) => Math.abs(p.x - vw / 2) < 130 && p.y < 150);
    this.notch.clear();
    this.seen.ring = null;
    const stage = porch(vw, foes.length);
    this.signs.splice(
      0,
      Infinity,
      roster(
        vw,
        foes.length,
        foes.some((f) => isSeat(names[f.slot] ?? "")),
      ),
      [vw / 2 - PORCH.wide, stage.drop + PORCH.top, vw / 2 + PORCH.wide, stage.drop + PORCH.foot],
      ...this.told,
    );
    const out: [Fighter, number][] = [];
    const bearing = (o: { x: number; z: number }): number =>
      Math.atan2(o.x - me.x, o.z - me.z) - heading;
    const hot = threats.filter((t) => t.kind !== "lock").map(bearing);
    for (const f of w.fighters.toSorted(
      (a, z) => Number(z.slot === me.target) - Number(a.slot === me.target),
    )) {
      if (f === me || !alive(f)) continue;
      const foe = f.team !== me.team;
      const mid = spot(f, SYSTEM.body.center);
      const tag = names[f.slot] ?? "";
      const seated = isSeat(tag);
      const lines = [foe ? nameOf(f.machine) : "", seated ? "" : tag].filter(Boolean);
      const sign: Sign = { seat: seated ? tag : "", lines };
      const roof = (x: number, half: number): number => eaves(x, half, vw, foes.length);
      if (foe && f.slot === me.target && mid.front)
        this.lock(w, me, f, mid, spot, side(me.team), sign, roof, bearing, vw, vh);
      else {
        const inside = mid.front && mid.x > 24 && mid.x < vw - 24 && mid.y > 24 && mid.y < vh - 24;
        if (inside) this.crown(f, spot(f, 21.5), side(f.team), foe, sign, roof, rack, vw, vh);
        else if (!foe || !hot.some((a) => Math.cos(a - bearing(f)) > 0.94))
          out.push([f, bearing(f)]);
      }
    }
    for (const [f, way] of out) this.beyond(f, me, way, side(f.team), vw, vh);
    this.alarms(view, index, me, threats, heading, stage, vw, vh);
  }

  private lock(
    w: World,
    me: Fighter,
    f: Fighter,
    m: Spot,
    spot: (f: Fighter, up: number) => Spot,
    own: string,
    sign: Sign,
    roof: (x: number, half: number) => number,
    bearing: (o: Fighter) => number,
    vw: number,
    vh: number,
  ): void {
    const { b } = this;
    const { red } = lockState(w, me);
    const height = Math.abs(spot(f, 0).y - spot(f, 17).y);
    const r =
      Math.min(vh * 0.2, Math.max(44, height * 0.84)) *
      (1 + Math.max(0, 1 - this.lockAge / 9) * 0.9);
    const free = f.yellowLock > 0 || f.invincibleLeft > 0;
    const wall =
      segmentHit(w.stage, me.x, me.y + 11, me.z, f.x, f.y + SYSTEM.body.center, f.z) >= 0;
    const blow = spec(me).melee.n;
    const near =
      red &&
      Math.hypot(f.x - me.x, f.z - me.z) <=
        rushLimit(me, blow, blow.stretch) - me.rushFled + windup(blow);
    const hold = free ? "free" : red ? "red" : "far";
    this.bracket(m.x, m.y, r, hold, near, wall);
    const mate = w.fighters.find(
      (q) => q.team === me.team && q !== me && alive(q) && q.target === f.slot,
    );
    if (mate) {
      const [half, away] = [red ? 0.72 : 0.5, r + 18];
      const way = Math.sin(bearing(mate) - bearing(f)) > 0 ? -1 : 1;
      this.arc(m.x, m.y, away, way > 0 ? 0 : Math.PI, half, own);
      this.pip(m.x + way * Math.cos(half) * away, m.y - Math.sin(half) * away + 4, own, 0.8);
    }
    const mine = spot(me, 9);
    const gap = r + (mate ? 34 : 22);
    const spare = holdsOut(w, f);
    const lead = spare ? LEAD : 0;
    const long = Math.max(LIFE.wide, this.long(sign, lead));
    const plates = w.fighters
      .filter((q) => q !== me && q !== f && alive(q))
      .map((q) => spot(q, 21.5));
    const cost = (left: boolean): number => {
      const way = left ? -1 : 1;
      const near = m.x + way * gap;
      const far = near + way * long;
      const over = (p: Spot, reach: number): boolean =>
        p.front && (p.x + way * reach - near) * way > 0 && (far - p.x + way * reach) * way > 0;
      const blocked = over(mine, r * 0.9) && Math.abs(mine.y - m.y) < r * 1.8;
      const crowded = plates.some((p) => over(p, 80) && p.y > m.y - 120 && p.y < m.y + 150);
      return (
        (far < 14 || far > vw - 14 ? 8 : 0) +
        (blocked ? 4 : 0) +
        (crowded ? 2 : 0) +
        (left === this.column.left ? 0 : 1)
      );
    };
    const flip = cost(true) < cost(false);
    const x = flip ? m.x - gap : m.x + gap;
    const tall = this.high(sign);
    const top = roof(flip ? x - long / 2 : x + long / 2, long / 2);
    const y = Math.min(vh - COLUMN - 60, Math.max(m.y + 14, top + tall + 56));
    this.column = { x, y, left: flip, top: y - 56 - tall, own };
    const { color } = HOLDS[hold];
    this.seen.ring = {
      x: flip ? m.x + gap : m.x - gap,
      y: m.y,
      hold,
      color,
      align: flip ? "left" : "right",
    };
    const align = flip ? "right" : "left";
    const k = f.hp / f.hpMax;
    this.called(sign, flip ? x : x + lead, y - 54, align);
    if (spare)
      token(b, flip ? x - this.first(sign) - LEAD : x, y - 48 - sign.lines.length * NAME.line);
    b.figure(String(f.hp), x, y, 74, SALT, { align, bare: true });
    this.signs.push([flip ? x - long : x, y - 56 - tall, flip ? x : x + long, y + 24]);
    const out = (r + 40) * Math.SQRT1_2 * (flip ? 1 : -1);
    this.perch(f.slot, roof, vw, [
      [m.x + out, m.y - Math.abs(out)],
      [m.x - out, m.y - Math.abs(out)],
      [m.x, m.y - r - 34],
      [m.x + out, m.y + Math.abs(out)],
    ]);
    const from = flip ? x - LIFE.wide : x;
    b.slab(from - 3, y + 6, LIFE.wide + 6, LIFE.tall + 6, alpha(INK, 0.86));
    b.slab(from, y + 9, LIFE.wide * k, LIFE.tall, SALT);
    const decoy = w.shots.some((s) => s.spec.lure && !s.dead && s.owner === f.slot);
    const tag: State | null = decoy ? "decoy" : f.slowLeft > 0 ? "mired" : null;
    const above = m.y - r - 46 > EAVE;
    const under = m.y + r * 1.2 + 26;
    if (tag) this.tile(STATES[tag], m.x, above ? m.y - r - 26 : under);
    if (this.dry) this.spent(m.x, tag && !above ? under + 46 : under);
  }

  private arc(
    x: number,
    y: number,
    r: number,
    at: number,
    half: number,
    color: string,
    [under, over]: readonly [number, number] = RING.thin,
  ): void {
    const { g } = this.b;
    for (const [wide, tint] of [
      [under, alpha(INK, 0.8)],
      [over, color],
    ] as const) {
      g.lineWidth = wide;
      g.strokeStyle = tint;
      g.beginPath();
      g.arc(x, y, r, at - half, at + half);
      g.stroke();
    }
  }

  private first({ seat: tag, lines: [name = ""] }: Sign): number {
    return (tag ? SEAT + 10 : 0) + this.b.sayLong(name, NAME.size);
  }

  private long(sign: Sign, lead = 0): number {
    return Math.max(
      this.first(sign) + lead,
      ...sign.lines.slice(1).map((s) => this.b.sayLong(s, PLAYER)),
    );
  }

  private high({ seat: tag, lines }: Sign): number {
    return Math.max(lines.length * NAME.line, tag ? NAME.seat + NAME.rise : 0);
  }

  private called(sign: Sign, x: number, foot: number, align: CanvasTextAlign): void {
    const { b } = this;
    const { seat: tag, lines } = sign;
    const bare = true;
    lines
      .slice(1)
      .forEach((s, i) =>
        b.say(s, x, foot - (lines.length - 2 - i) * NAME.line, PLAYER, SALT, { align, bare }),
      );
    const y = foot - Math.max(0, lines.length - 1) * NAME.line;
    const [name = ""] = lines;
    if (!tag) return void b.say(name, x, y, NAME.size, SALT, { align, bare });
    const wide = this.first(sign);
    const left = x - (align === "center" ? wide / 2 : align === "right" ? wide : 0);
    seat(b, tag, left, y - NAME.seat, NAME.seat);
    b.say(name, left + SEAT + 10, y - NAME.rise, NAME.size, SALT, { bare });
  }

  private tile(sign: (typeof STATES)[State], x: number, y: number): void {
    const { b } = this;
    b.slab(x - 26, y - 19, 44, 38, alpha(INK, 0.86));
    trace(b.g, sign, x, y, 0.76, SALT);
  }

  private spent(x: number, y: number): void {
    const { b } = this;
    const lit = this.frames % 30 < 15;
    b.slab(x - 46, y - 19, 84, 38, lit ? SALT : alpha(INK, 0.86));
    trace(b.g, RELOAD, x - 20, y, 0.84, lit ? INK : SALT);
    cap(b, this.caps("shot"), x + 2, y - 14, 28, true, lit, 34);
  }

  private bracket(x: number, y: number, r: number, hold: Hold, near: boolean, wall: boolean): void {
    const { g } = this.b;
    const { color, half, turns } = HOLDS[hold];
    const reach = near && hold === "red" ? TOUCH : half;
    g.save();
    if (wall) g.setLineDash([14, 9]);
    for (const q of turns)
      this.arc(x, y, r, (q * Math.PI) / 2, reach, color, near ? RING.bold : RING.thin);
    g.restore();
  }

  private pip(x: number, y: number, color: string, k = 1): void {
    const { b } = this;
    b.shape([
      [x - 18 * k, y - 23 * k],
      [x + 18 * k, y - 23 * k],
      [x, y],
    ]);
    b.g.lineWidth = 6;
    b.g.strokeStyle = alpha(INK, 0.9);
    b.g.stroke();
    b.g.fillStyle = color;
    b.g.fill();
  }

  private crown(
    f: Fighter,
    p: Spot,
    color: string,
    foe: boolean,
    sign: Sign,
    roof: (x: number, half: number) => number,
    rack: number,
    vw: number,
    vh: number,
  ): void {
    const { b } = this;
    const tall = this.high(sign);
    const half = Math.max(44, this.long(sign) / 2);
    const x = Math.min(vw - half - 24, Math.max(half + 24, p.x));
    const floor =
      x - half < MATE.x + MATE.wide
        ? MATE.foot + MATE.tall
        : x + half > vw - RACK
          ? FOOT + rack
          : 0;
    const y = Math.min(vh - floor - 12, Math.max(roof(x, half) + 52 + tall, p.y));
    this.pip(x, y - 2, color);
    const wide = 80;
    const k = f.hp / f.hpMax;
    b.slab(x - wide / 2 - 4, y - 43, wide + 6, 14, alpha(INK, 0.86));
    b.slab(x - wide / 2, y - 40, wide * k, 8, foe ? SALT : vigour(k));
    this.called(sign, x, y - 52, "center");
    this.signs.push([x - half, y - 56 - tall, x + half, y]);
    this.perch(f.slot, roof, vw, [
      [x, y - 84 - tall],
      [x + half + 32, y - 38],
      [x - half - 32, y - 38],
    ]);
  }

  private perch(
    slot: number,
    roof: (x: number, half: number) => number,
    vw: number,
    spots: readonly [number, number][],
  ): void {
    const reach = 22;
    const clear = ([x, y]: readonly [number, number]): boolean =>
      x > reach &&
      x < vw - reach &&
      y - reach > roof(x, reach) &&
      this.signs.every(
        ([left, top, right, foot]) =>
          x < left - reach || x > right + reach || y < top - reach || y > foot + reach,
      );
    this.notch.set(slot, spots.find(clear) ?? spots[0]!);
  }

  private beside([x, from]: readonly [number, number], reach: number): [number, number] {
    let y = from;
    for (const [left, top, right, foot] of this.signs)
      if (x > left - reach && x < right + reach && y > top - reach && y < foot + reach)
        y = y < (top + foot) / 2 && top - reach > EAVE ? top - reach : foot + reach;
    return [x, y];
  }

  private beyond(
    f: Fighter,
    me: Fighter,
    bearing: number,
    color: string,
    vw: number,
    vh: number,
  ): void {
    const { b } = this;
    const { g } = b;
    const [x, y] = this.beside(around(bearing, vw, vh), 30);
    this.signs.push([x - 16, y - 16, x + 16, y + 16]);
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(y - vh / 2, x - vw / 2));
    b.shape([
      [30, 0],
      [-10, -22],
      [0, 0],
      [-10, 22],
    ]);
    const weak = f.team === me.team && f.hp / f.hpMax < 0.3;
    for (const [wide, tint] of [
      [15, alpha(INK, 0.86)],
      [7, weak && this.frames % 30 < 15 ? SALT : color],
    ] as const) {
      g.lineWidth = wide;
      g.strokeStyle = tint;
      g.stroke();
    }
    g.fillStyle = alpha(INK, 0.86);
    g.fill();
    g.restore();
  }

  private alarms(
    view: Scene,
    index: number,
    me: Fighter,
    threats: readonly Threat[],
    heading: number,
    stage: { half: number; drop: number },
    vw: number,
    vh: number,
  ): void {
    const fore: Threat[] = [];
    const rest: Threat[] = [];
    for (const t of threats) {
      const p = view.project(
        index,
        t.x,
        t.y + (t.kind === "melee" || t.kind === "lock" ? 9 : 0),
        t.z,
      );
      (p.front && Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.94 ? fore : rest).push(t);
    }
    const taken: number[] = [];
    this.seen.alarm = null;
    for (const t of worst(rest)) {
      const way = Math.atan2(t.x - me.x, t.z - me.z) - heading;
      if (taken.some((a) => Math.cos(a - way) > SPLIT)) continue;
      taken.push(way);
      const [x, y] = this.beside(around(way, vw, vh), 52);
      this.arrow(t, x, y, Math.atan2(y - vh / 2, x - vw / 2));
      const right = x > vw / 2;
      const coming = t.kind !== "lock";
      const color = coming ? hueOf(t) : GOLD;
      const align = right ? "right" : "left";
      this.seen.alarm ??= { x: right ? x - ASIDE : x + ASIDE, y, coming, color, align };
    }
    for (const [slot, at] of this.notch) {
      const t = worst(fore.filter((q) => q.by === slot))[0];
      if (t) this.intent(t, at[0], at[1], slot === me.target);
    }
    this.ahead.draw(fore, this.frames, vw / 2, stage);
    const { sign } = this.ahead;
    if (!sign) return;
    const { coming, color, sink } = sign;
    this.seen.alarm ??= { x: vw / 2, y: stage.drop + sink, coming, color, align: "center" };
  }

  private intent(t: Threat, x: number, y: number, marked: boolean): void {
    const { b } = this;
    if (marked && t.kind === "shot") return;
    const beat = t.kind === "lock" ? 0.86 : 1.14 + 0.12 * Math.sin(this.frames * 0.6);
    badge(b, t.kind, x, y, beat, hueOf(t));
  }

  private arrow(t: Threat, x: number, y: number, angle: number): void {
    const { b } = this;
    const { g } = b;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    if (t.kind === "lock") {
      g.translate(18, 0);
      for (const [w, c] of [
        [14, alpha(INK, 0.85)],
        [7, GOLD],
      ] as const) {
        g.lineWidth = w;
        g.strokeStyle = c;
        g.stroke(new Path2D(LOCK));
      }
      g.restore();
      return;
    }
    const k = (t.wait ? 0.8 : 1.05) + t.near * 0.4 + beatOf(t) * 0.1;
    const color = hueOf(t);
    g.scale(k, k);
    b.shape([
      [74, 0],
      [24, -50],
      [38, 0],
      [24, 50],
    ]);
    g.lineWidth = 8;
    g.strokeStyle = alpha(INK, 0.9);
    g.stroke();
    g.fillStyle = color;
    g.fill();
    g.restore();
    badge(b, t.kind, x, y, 1.12, color);
  }

  chain(vw: number, vh: number): void {
    const { b } = this;
    const { g } = b;
    const c = this.tally.shown(this.last);
    if (!c) return;
    g.globalAlpha = Math.min(1, (LINGER - c.age) / 12);
    const pop = Math.max(0, 1 - c.age / 7);
    const { x, y, left, top, own } = this.column;
    const grow = 1 + pop * 0.27;
    const digits = b.figureLong(String(c.dmg), 52) * grow + 30;
    const count = `${c.hits} HIT`;
    const hits = c.hits > 1 ? b.figureLong(count, 34) + 12 : 0;
    const at = Math.min(vw - digits - hits - 20, Math.max(20, left ? x - digits - hits : x - 4));
    const from = y + 26 + TOTAL < vh - 90 ? y + 26 : top - TOTAL - 34;
    b.slab(at, from - pop * 5, digits, TOTAL + pop * 10, pop > 0.5 ? SALT : own);
    b.figure(String(c.dmg), at + digits / 2 + 3, from + 39 + pop * 4, 52, INK, {
      align: "center",
      grow,
    });
    if (hits) b.figure(count, at + digits + 12, from + 37, 34, SALT, { bare: true });
    g.globalAlpha = 1;
  }
}
