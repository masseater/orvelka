import {
  ALERT,
  BURST,
  INK,
  RELOAD,
  SALT,
  SPACE,
  STATES,
  alpha,
  trace,
  type Brush,
} from "#/lettering/index.ts";
import { nameOf } from "#/names.ts";
import { ST, alive, bySlot, holdsOut, spec, type Fighter, type World } from "#/sim/index.ts";
import { BURSTS, SYSTEM } from "#/tuning/index.ts";
import { BOT } from "#/words.ts";
import { ROUND } from "./chart.ts";
import { ORDERS } from "./pictures.ts";
import { SEAT, isSeat, seat } from "./seat.ts";
import type { Box } from "./slate.ts";
import { TOLD } from "./told.ts";
import { Wound, vigour } from "./vigour.ts";

const BAR = { top: 24, tall: 26, core: 94 } as const;
const TIMER = { wide: 146, tall: 64, top: 10 } as const;
const CARD = { wide: 322, tall: 56, gap: SPACE.gap, top: 70, chip: 62 } as const;
const LOSS = { foot: 112, life: 130 } as const;
const PITCH = CARD.tall + CARD.gap;
const NAME = 160;
const TILE = 44;
const AHEAD = 156;
const MARGIN = 26;
const ECHO = 100;
const BLINK = 40;
const TOKEN = 26;
const TIGHT = 160;

export const MATE = { x: 102, foot: 260, wide: CARD.wide + TILE + 94, tall: CARD.tall } as const;

const longOf = (vw: number): number => Math.min(520, vw * 0.271);
const edgeOf = (vw: number): number => BAR.core + longOf(vw);
export const hoist = (vw: number): number => vw / 2 - edgeOf(vw);
const cardsUntil = (rows: number): number => CARD.top + rows * PITCH;
export const lane = (vw: number): number => (edgeOf(vw) - CARD.wide - MARGIN) * 2;

export function porch(vw: number, foes: number): { half: number; drop: number } {
  const half = edgeOf(vw) - CARD.wide - TILE - MARGIN;
  return half < TIGHT ? { half: 300, drop: cardsUntil(foes) - CARD.top + 4 } : { half, drop: 0 };
}

export function roster(vw: number, foes: number, seated: boolean): Box {
  const edge = vw / 2 + edgeOf(vw);
  const aside = CARD.wide + TILE + (seated ? SEAT + CARD.gap : 0);
  return [edge - aside - 20, CARD.top, edge + 12, cardsUntil(foes)];
}

export function berth(vw: number): { x: number; y: number } {
  const x = vw - 22 - ROUND;
  return { x, y: ROUND + (x - ROUND - 4 >= vw / 2 + edgeOf(vw) + 150 ? 22 : LOSS.foot + 6) };
}

export function eaves(x: number, half: number, vw: number, foes: number): number {
  const off = Math.abs(x - vw / 2);
  const edge = edgeOf(vw);
  const chart = berth(vw);
  if (x + half > chart.x - ROUND - 8) return chart.y + ROUND + 14;
  if (x > vw / 2 && off + half > edge - CARD.wide - MARGIN && off - half < edge + MARGIN)
    return cardsUntil(foes);
  return off < edge - CARD.wide ? AHEAD : off - half < edge + 130 ? BAR.top + BAR.tall + 14 : 0;
}

export const burstLeft = (f: Fighter): number => {
  const kind = BURSTS[f.burstType]!;
  return Math.min(1, f.burstLeft / (f.burstLeft > kind.half ? kind.full : kind.half));
};

export const pays = (w: World, f: Fighter): boolean =>
  !w.setup.training && w.gauge[f.team as 0 | 1] <= spec(f).cost;

interface Loss {
  sum: number;
  age: number;
}

export function token(b: Brush, x: number, y: number): void {
  b.slab(x, y, 22, 24, SALT);
  trace(b.g, STATES.spare, x + 13.5, y + 12, 0.5, INK);
}

export class Forces {
  private readonly b: Brush;
  private readonly ghost: [number, number] = [SYSTEM.teamGauge, SYSTEM.teamGauge];
  private readonly fell: readonly [Loss, Loss] = [
    { sum: 0, age: LOSS.life },
    { sum: 0, age: LOSS.life },
  ];
  private readonly wounds = new Map<number, Wound>();
  private frames = 0;
  private told = 0;
  private veil = 0;
  covered = false;

  constructor(b: Brush) {
    this.b = b;
  }

  tick(w: World, me: Fighter): void {
    this.frames++;
    this.told = Math.max(0, this.told - 1);
    this.veil += ((this.covered ? 1 : 0) - this.veil) * 0.2;
    for (const t of [0, 1] as const) this.ghost[t] += (w.gauge[t] - this.ghost[t]) * 0.045;
    for (const q of this.fell) q.age++;
    for (const f of w.fighters) {
      let wound = this.wounds.get(f.slot);
      if (!wound) this.wounds.set(f.slot, (wound = new Wound()));
      wound.tick(f.hp);
    }
    for (const e of w.events) {
      if (e.t === "order" && e.a === me.slot) this.told = ECHO;
      if (e.t !== "kill") continue;
      const q = this.fell[bySlot(w, e.a)!.team as 0 | 1];
      q.sum = e.v + (q.age < LOSS.life ? q.sum : 0);
      q.age = 0;
    }
  }

  boxes(vw: number, foes: number): Box[] {
    const mid = vw / 2;
    const edge = edgeOf(vw);
    const [out, core] = [edge + 150, TIMER.wide / 2 + 24];
    const [brow, foot] = [CARD.top - 6, cardsUntil(Math.max(1, foes)) + 6];
    return [
      [mid - out, 0, mid + out, brow],
      [mid - out, brow, mid - edge + 10, LOSS.foot],
      [mid - core, brow, mid + core, TIMER.top + TIMER.tall + 4],
      [mid + core - TOKEN, TIMER.top + TIMER.tall + 4, mid + core, foot],
      [mid + core, brow, mid + edge + 16, foot],
      [mid + edge + 16, brow, mid + out, LOSS.foot],
    ];
  }

  draw(
    w: World,
    me: Fighter,
    home: number,
    side: (team: number) => string,
    names: Record<number, string>,
    vw: number,
  ): void {
    const mid = vw / 2;
    const long = longOf(vw);
    const mark = w.fighters.find((f) => f.slot === me.target);
    ([home, 1 - home] as (0 | 1)[]).forEach((team, right) => {
      const crew = w.fighters.filter((f) => f.team === team);
      const costly = crew.filter(alive).toSorted((a, z) => spec(z).cost - spec(a).cost)[0];
      const next = team === me.team ? me : mark?.team === team && alive(mark) ? mark : costly;
      const x = right ? mid + BAR.core : mid - BAR.core - long;
      this.bar(
        w.gauge[team],
        this.ghost[team],
        next && alive(next) ? spec(next).cost : 0,
        side(team),
        x,
        long,
        !!right,
      );
      this.loss(team, side(team), right ? x + long + 20 : x - 4, !!right);
      if (right)
        crew.forEach((f, row) => {
          const y = CARD.top + row * PITCH;
          const left = mid + BAR.core + long - CARD.wide - row * 13;
          const name = names[f.slot] ?? "";
          this.card(w, f, me, side(team), name, left, y);
          const aside = isSeat(name) ? SEAT + CARD.gap : 0;
          if (alive(f)) this.burst(f, left - TILE - 5 - aside, y, false);
        });
    });
    this.clock(w, mid);
  }

  mate(
    w: World,
    me: Fighter,
    side: (team: number) => string,
    names: Record<number, string>,
    vh: number,
  ): void {
    const f = w.fighters.find((q) => q.team === me.team && q !== me);
    if (!f) return;
    const [x, y, color] = [MATE.x, vh - MATE.foot - CARD.tall, side(f.team)];
    this.card(w, f, me, color, names[f.slot] ?? "", x, y);
    this.burst(f, x + CARD.wide + 5, y, true);
    if (this.told && (names[f.slot] ?? BOT) === BOT)
      this.order(me.order, x + CARD.wide + TILE + 12, y, color);
  }

  private clock(w: World, mid: number): void {
    const { b, veil } = this;
    const free = w.setup.training;
    const sec = Math.ceil(w.timeLeft / 60);
    const late = !free && sec <= 30;
    const beat = late && w.timeLeft % 60 > 40;
    const x = mid - TIMER.wide / 2 - 7;
    const paper = beat ? ALERT : INK;
    b.slab(x, TIMER.top, TIMER.wide, TIMER.tall, alpha(paper, (beat ? 1 : 0.86) - veil * 0.6));
    const ink = alpha(late && !beat ? ALERT : SALT, 1 - veil * 0.4);
    if (free) b.seal("∞", mid, 62, 58, ink);
    else b.figure(String(sec), mid - 1, 68, 74, ink, { align: "center" });
  }

  private loss(team: 0 | 1, color: string, x: number, right: boolean): void {
    const { sum, age } = this.fell[team];
    if (age >= LOSS.life) return;
    const { b } = this;
    b.g.globalAlpha = Math.min(1, (LOSS.life - age) / 14);
    b.figure(`-${sum}`, x, LOSS.foot - 12, 42, age < 10 && age % 4 < 2 ? SALT : color, {
      align: right ? "left" : "right",
      bare: true,
    });
    b.g.globalAlpha = 1;
  }

  private bar(
    now: number,
    ghost: number,
    cost: number,
    color: string,
    x: number,
    long: number,
    right: boolean,
  ): void {
    const { b } = this;
    const { g } = b;
    const { top, tall } = BAR;
    const whole = SYSTEM.teamGauge;
    const span = (from: number, to: number): [number, number] => {
      const [a, z] = [(from / whole) * long, (to / whole) * long];
      return right ? [x + a, z - a] : [x + long - z, z - a];
    };
    const strip = (from: number, to: number, tint: string): void =>
      b.slab(...([span(from, to)[0], top, span(from, to)[1], tall, tint] as const));
    b.slab(x - 5, top - 5, long + 10, tall + 10, alpha(INK, 0.78));
    if (ghost > now + 1) strip(now, ghost, SALT);
    strip(0, now, color);
    const last = cost > 0 && now <= cost;
    if (cost && now > 0) {
      const [at, wide] = span(Math.max(0, now - cost), now);
      b.within(at, top, wide, tall, () => {
        g.strokeStyle = alpha(INK, last && this.frames % BLINK < BLINK / 2 ? 0.72 : 0.36);
        g.lineWidth = 5;
        g.beginPath();
        for (let q = -30; q < wide + 10; q += 14) {
          g.moveTo(at + q, top + tall + 2);
          g.lineTo(at + q + 26, top - 2);
        }
        g.stroke();
      });
    }
    for (let v = 1000; v < whole; v += 1000)
      b.slab(span(0, v)[0] + (right ? span(0, v)[1] : 0) - 1.5, top, 3, tall, alpha(INK, 0.5));
    b.figure(String(now), right ? x + long + 20 : x - 4, top + 32, 52, last ? ALERT : SALT, {
      align: right ? "left" : "right",
      bare: true,
    });
  }

  private card(
    w: World,
    f: Fighter,
    me: Fighter,
    color: string,
    name: string,
    x: number,
    y: number,
  ): void {
    const { b } = this;
    const { wide, tall, chip, gap } = CARD;
    const { cost } = spec(f);
    const own = f.team === me.team;
    const seated = isSeat(name);
    const live = alive(f);
    const locked = live && f.slot === me.target;
    const wound = this.wounds.get(f.slot);
    const last = live && pays(w, f);
    const blink = last && this.frames % BLINK < BLINK / 2;
    const [paper, ink] = locked ? [color, INK] : [alpha(INK, live ? 0.82 : 0.58), SALT];
    if (seated) seat(b, name, x - SEAT - gap, y, tall);
    b.slab(x, y, wide, tall, paper);
    b.slab(x, y, chip, tall, locked || blink ? INK : alpha(color, live ? 1 : 0.45));
    b.figure(String(cost), x + chip / 2 + 6, y + 39, 34, locked || blink ? color : INK, {
      align: "center",
    });
    const left = x + chip + 18;
    const right = x + wide - 4;
    const faint = alpha(ink, live ? 1 : 0.6);
    const lying = own && (f.state === ST.down || f.state === ST.knock);
    const under =
      f.standLeft > 0
        ? TOLD.stand
        : (!seated && name) || (lying ? TOLD.down : last ? TOLD.last : "");
    const spare = live && holdsOut(w, f);
    const lead = spare ? TOKEN : 0;
    if (spare) token(b, left - 3, y + (under ? 5 : 14));
    b.say(nameOf(f.machine), left + lead, y + (under ? 25 : 34), under || spare ? 20 : 24, faint, {
      room: NAME - lead,
    });
    if (under) b.say(under, left - 4, y + 45, 18, alpha(ink, 0.82), { room: NAME });
    if (!live) {
      trace(b.g, RELOAD, right - 46, y + 28, 0.8, faint);
      const wait = Math.max(1, Math.ceil((f.stateLength - f.stateFrame) / 60));
      b.figure(String(wait), right, y + 43, 52, faint, { align: "right" });
      return;
    }
    const k = f.hp / f.hpMax;
    const tone = own ? vigour(k) : SALT;
    const digits = right + (wound?.shake(5) ?? 0);
    b.figure(String(f.hp), digits, y + 43, 52, own ? tone : ink, { align: "right" });
    const [from, full, thick] = [x + chip + 3, wide - chip - 3, 6];
    b.slab(from, y + tall - thick, full, thick, alpha(INK, locked ? 0.9 : 0.4));
    b.slab(from, y + tall - thick, (full * (wound?.ghost ?? f.hp)) / f.hpMax, thick, ALERT);
    b.slab(from, y + tall - thick, full * k, thick, tone);
  }

  private burst(f: Fighter, x: number, y: number, known: boolean): void {
    const { b } = this;
    const { tall } = CARD;
    const on = f.burstLeft > 0;
    const ready = on || f.ex >= 50;
    if (!known && !ready) return;
    const color = ready ? BURST[f.burstType]! : alpha(SALT, 0.5);
    const mark = (ink: string): void =>
      b.seal(BURSTS[f.burstType]!.name, x + TILE / 2 + 6, y + 36, 30, ink);
    b.slab(x, y, TILE, tall, alpha(INK, 0.86));
    mark(color);
    if (on) return b.pour(x, y, TILE, tall, burstLeft(f), color, () => mark(INK));
    const level = known ? f.ex / 100 : f.ex >= 100 ? 1 : 0.5;
    b.slab(x, y + tall - 6, TILE * level, 6, color);
  }

  private order(order: number, x: number, y: number, color: string): void {
    const { b, told } = this;
    const { tall } = CARD;
    const age = ECHO - told;
    const grown = Math.min(1, age / 5);
    b.g.save();
    b.g.globalAlpha = Math.min(1, told / 10);
    b.slab(x, y, 62 * grown, tall, age < 6 ? SALT : color);
    if (grown === 1) trace(b.g, ORDERS[order]!, x + 37, y + tall / 2, 1.05, INK);
    b.g.restore();
  }
}
