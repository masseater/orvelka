import {
  INK,
  LEAN,
  RELOAD,
  SALT,
  SIDE,
  SPACE,
  alpha,
  strokesFor,
  trace,
  type Brush,
} from "#/lettering/index.ts";
import { alive, isReacting, type Fighter, type World } from "#/sim/index.ts";
import type { ActionDef } from "#/tuning/index.ts";
import { FOOT } from "./hull.ts";
import { arcade, cap, charged, holdCap, pointer, pressed, type Caps } from "./keys.ts";
import type { Box } from "./slate.ts";
import { formsOf, stockOf, type Form, type Item, type Key, type Load } from "./stock.ts";

const EDGE = 74;
const GAP = SPACE.gap;
const MAIN = { wide: 318, tall: 104, cap: 34 } as const;
const HOLD = { wide: 78, cap: 28 } as const;
const TILE = { tall: 92, cap: 28 } as const;
const MINI = { tall: 40 } as const;
const FORM = { tall: 34, pip: 26 } as const;
const BLOCK = HOLD.wide + GAP + MAIN.wide;
const ROW = [FOOT + MAIN.tall, FOOT + MAIN.tall + GAP + TILE.tall] as const;
const KEYS = ["sub", "spShot", "spMelee"] as const;
const ROUNDS = 12;
const TENTHS = 10;

export const RACK = EDGE + BLOCK + 40;

interface Beat {
  count: number;
  live: number;
  shot: number;
  back: number;
}

interface Look {
  ink: string;
  lit: boolean;
  on: boolean;
}

export class Rack {
  private readonly b: Brush;
  private items: Item[] = [];
  private forms: Form[] = [];
  private left = 0;
  private total = 1;
  private readonly beats = new Map<string, Beat>();
  private readonly brim = new Map<Key, number>();
  private still = false;
  private frames = 0;
  private veil = 0;
  private turned = 0;
  caps: Caps = arcade;
  covered = false;

  constructor(b: Brush) {
    this.b = b;
  }

  get height(): number {
    const minis = Math.max(...KEYS.map((key) => this.of(key)?.tabs.length ?? 0));
    const forms = this.forms.length ? FORM.tall + GAP : 0;
    return ROW[1] - FOOT + minis * (MINI.tall + GAP) + forms;
  }

  boxes(vw: number, vh: number): Box[] {
    const top = vh - FOOT - this.height - 8;
    const far = this.of("chargeMelee") ? HOLD.wide + GAP : 0;
    return [[vw - EDGE - BLOCK - far - 6, top, vw, vh - FOOT + 8]];
  }

  private of(key: Key): Item | undefined {
    return this.items.find((q) => q.line.key === key);
  }

  ready(key: Key): boolean {
    return this.of(key)?.ready ?? false;
  }

  asks(key: Key): boolean {
    return this.of(key)?.load?.hand === "asks";
  }

  tick(w: World, me: Fighter): void {
    this.frames++;
    this.veil += ((this.covered ? 1 : 0) - this.veil) * 0.2;
    this.still = !alive(me) || isReacting(me);
    this.items = stockOf(w, me).map((q) => ({ ...q, ready: q.ready && !this.still }));
    const forms = formsOf(me);
    if (forms.some((f, i) => f.on !== (this.forms[i] ?? f).on)) this.turned = 1;
    this.forms = forms;
    this.turned *= 0.84;
    if (me.modeLeft > this.left) this.total = me.modeLeft;
    this.left = me.modeLeft;
    for (const { line, load, tabs, hold, away } of this.items) {
      this.brim.set(line.key, hold >= 1 ? (this.brim.get(line.key) ?? 0) + 1 : 0);
      if (load) this.beat(line.act.id, load, away ? 0 : load.count);
      for (const t of tabs) this.beat(t.tab.act.id, t.load, t.load.count);
    }
  }

  private beat(id: string, { count }: Load, live: number): void {
    const had = this.beats.get(id);
    if (!had) {
      this.beats.set(id, { count, live, shot: 0, back: 0 });
      return;
    }
    had.shot = count < had.count ? 1 : had.shot * 0.84;
    had.back = had.live < 1 && live > 0 ? 1 : Math.max(0, had.back - 1 / 34);
    had.count = count;
    had.live = live;
  }

  private look(id: string, on: boolean, full = 0): Look {
    if (this.still) return { lit: false, on: false, ink: alpha(SALT, 0.42) };
    const back = this.beats.get(id)?.back ?? 0;
    const lit = (back > 0 && Math.floor(back * 6) % 2 === 1) || (on && charged(full));
    return { lit, on, ink: lit ? INK : on ? SALT : alpha(SALT, 0.72) };
  }

  private plate(
    x: number,
    y: number,
    wide: number,
    tall: number,
    { lit, on }: Look,
    part: number,
  ): void {
    const { b } = this;
    const dark = (on ? 0.86 : 0.74) * (1 - this.veil * 0.62);
    b.slab(x, y, wide, tall, lit ? SALT : alpha(INK, dark));
    if (!lit) b.pour(x, y, wide, tall, part, alpha(SALT, this.still ? 0.16 : 0.38));
  }

  private remains(out: readonly number[], x: number, foot: number, wide: number): void {
    const each = (wide + 4) / Math.max(1, out.length);
    out.forEach((k, i) => {
      this.b.slab(x + i * each, foot - 7, each - 4, 7, alpha(SIDE[0], 0.34));
      this.b.slab(x + i * each, foot - 7, (each - 4) * k, 7, SIDE[0]);
    });
  }

  draw(vw: number, vh: number): void {
    const foot = vh - FOOT;
    const left = vw - EDGE - BLOCK + this.turned * 26;
    const at = (x: number, y: number): number => left + x + (foot - y) * LEAN;
    const [main, hold, last] = [this.of("main"), this.of("chargeShot"), this.of("chargeMelee")];
    if (main) this.main(main, at(HOLD.wide + GAP, foot), vh - ROW[0]);
    if (hold) this.held(hold, at(0, foot), vh - ROW[0], MAIN.tall);
    const top = vh - ROW[1];
    const under = top + TILE.tall;
    if (last) this.held(last, at(-HOLD.wide - GAP, under), top, TILE.tall);
    const wide = (BLOCK - GAP * 2) / KEYS.length;
    KEYS.forEach((key, i) => {
      const item = this.of(key);
      if (!item) return;
      const x = i * (wide + GAP);
      this.tile(item, at(x, under), top, wide);
      item.tabs.forEach(({ tab, load }, n) => {
        const y = top - (n + 1) * (MINI.tall + GAP);
        this.mini(tab.act, load, at(x, y + MINI.tall), y, wide, tab.lever);
      });
    });
    if (this.forms.length) {
      const y = foot - this.height;
      this.shape(at(BLOCK, y + FORM.tall), y);
    }
  }

  private shape(right: number, y: number): void {
    const { b, forms } = this;
    const now = forms.findLastIndex((f) => f.on);
    const name = forms[now]?.name ?? forms[0]!.name;
    const lit = this.turned > 0.3 && this.frames % 6 < 3;
    const long = b.sayLong(name, 20) + 40;
    const wide = forms.map((_, i) => (i === Math.max(0, now) ? long : FORM.pip));
    let x = right - wide.reduce((a, w) => a + w + 4, -4);
    forms.forEach((f, i) => {
      const w = wide[i]!;
      const color = f.on ? (lit ? INK : SALT) : alpha(INK, 0.72);
      b.slab(x, y, w, FORM.tall, color);
      if (i === Math.max(0, now)) {
        b.say(name, x + w / 2 + 4, y + 24, 20, f.on && !lit ? INK : SALT, { align: "center" });
        if (this.left > 0)
          b.slab(x, y + FORM.tall - 5, w * Math.min(1, this.left / this.total), 5, SIDE[0]);
      }
      x += w + 4;
    });
  }

  private main({ line, load, ready, away }: Item, x: number, y: number): void {
    const { b } = this;
    const { wide, tall } = MAIN;
    const foot = y + tall;
    const inset = (yb: number): number => x + (foot - yb) * LEAN;
    const asks = load?.hand === "asks" && !this.still;
    const look = this.look(line.act.id, ready);
    const { ink, lit } = look;
    this.plate(x, y, wide, tall, look, away ? 1 - this.left / this.total : 0);
    const calls = asks && this.frames % 30 < 15;
    const long = cap(
      b,
      pressed(this.caps, "main"),
      inset(y + MAIN.cap),
      y,
      MAIN.cap,
      ready || calls,
      lit,
    );
    const sign = load?.hand ? RELOAD : strokesFor(line.act);
    const turn = load?.hand === "fills" ? load.part * Math.PI * 4 : 0;
    trace(b.g, sign, inset(foot - 34) + 38, foot - 34, 1.42, asks && calls ? SALT : ink, turn);
    this.of("main")!.tabs.forEach(({ tab, load: q }, i) => {
      const from = inset(y + 34) + long + 14 + i * 74;
      const shade = lit ? INK : q.count > 0 && !this.still ? SALT : alpha(SALT, 0.45);
      trace(b.g, strokesFor(tab.act), from + 14, y + 19, 0.58, shade);
      b.figure(String(q.count), from + 32, y + 30, 34, shade);
    });
    const kick = this.beats.get(line.act.id)?.shot ?? 0;
    const taken = load ? b.figureLong("8".repeat(String(load.max).length), 128) + 22 : 14;
    if (load)
      b.figure(String(load.count), x + wide + 6, foot - 9 + kick * 4, 128, ink, {
        align: "right",
        grow: 1 + kick * 0.16,
      });
    this.rounds(load, inset(foot - 12) + 80, foot - 12, wide - 80 - taken, look, kick);
  }

  private rounds(
    load: Load | null,
    x: number,
    foot: number,
    wide: number,
    { lit, on: live }: Look,
    kick: number,
  ): void {
    const { b } = this;
    const tall = 40;
    const y = foot - tall;
    const [on, off] = lit
      ? [INK, alpha(INK, 0.2)]
      : [alpha(SALT, live ? 1 : 0.42), alpha(SALT, this.still ? 0.14 : 0.2)];
    if (!load) return b.slab(x, y + tall - 12, wide, 12, on);
    const n = load.max > ROUNDS ? TENTHS : load.max;
    const each = (wide + 5) / n;
    const full = (load.count / load.max) * n;
    const filling = load.count < 1 || !load.each ? load.part * n : full + load.part;
    for (let i = 0; i < n; i++) {
      const from = x + i * each;
      const part = Math.min(1, Math.max(0, full - i));
      const next = Math.min(1, Math.max(0, filling - i));
      b.slab(from, y, each - 5, tall, off);
      if (part < 1 && next > 0 && (load.each || load.count < 1))
        b.slab(
          from,
          foot - tall * next,
          each - 5,
          tall * next,
          alpha(lit ? INK : SALT, this.still ? 0.2 : 0.45),
        );
      if (part > 0) b.slab(from, y, (each - 5) * part, tall, on);
      if (kick > 0.05 && i === Math.floor(full) && load.max <= ROUNDS)
        b.slab(
          from + (1 - kick) * 8,
          y - (1 - kick) * 34,
          each - 5,
          tall,
          alpha(lit ? INK : SALT, kick),
        );
    }
  }

  private tile(item: Item, x: number, y: number, wide: number): void {
    const { b } = this;
    const { line, load, out, ready } = item;
    const { tall } = TILE;
    const foot = y + tall;
    const inset = (yb: number): number => x + (foot - yb) * LEAN;
    const look = this.look(line.act.id, ready);
    const { ink, lit } = look;
    this.plate(x, y, wide, tall, look, load && !load.count ? load.part : 0);
    const long = cap(b, pressed(this.caps, line.key), inset(y + TILE.cap), y, TILE.cap, ready, lit);
    line.levers.forEach((lever, i) =>
      pointer(b, lever, inset(y + 14) + long + 14 + i * 18, y + 15, 7, ink),
    );
    const kick = this.beats.get(line.act.id)?.shot ?? 0;
    const counted = load && load.count > 0;
    trace(
      b.g,
      strokesFor(line.act),
      inset(foot - 31) + (counted ? 38 : wide / 2),
      foot - 32,
      1.28,
      ink,
    );
    if (counted) {
      b.figure(String(load.count), x + wide + 4, foot - 9 + kick * 5, 74, ink, {
        align: "right",
        grow: 1 + kick * 0.24,
      });
      if (load.count < load.max && load.part > 0)
        b.slab(x, foot - 5, wide * load.part, 5, alpha(lit ? INK : SALT, 0.75));
    }
    this.remains(out, x, foot, wide);
  }

  private held(item: Item, x: number, y: number, tall: number): void {
    const { b } = this;
    const { line, load, hold, out, ready } = item;
    const { wide } = HOLD;
    const foot = y + tall;
    const inset = (yb: number): number => x + (foot - yb) * LEAN;
    const look = this.look(line.act.id, ready, this.brim.get(line.key));
    const { ink, lit } = look;
    this.plate(x, y, wide, tall, look, hold > 0.02 ? hold : load && !load.count ? load.part : 0);
    const name = pressed(this.caps, line.key);
    holdCap(b, name, inset(y + HOLD.cap), y, HOLD.cap, wide, hold, ready, lit);
    trace(b.g, strokesFor(line.act), inset(foot - 32) + wide / 2, foot - 32, 1.12, ink);
    this.remains(out, x, foot, wide);
  }

  private mini(
    act: ActionDef,
    load: Load,
    x: number,
    y: number,
    wide: number,
    lever?: Parameters<typeof pointer>[1],
  ): void {
    const { b } = this;
    const { tall } = MINI;
    const ready = load.count > 0 && !this.still;
    const look = this.look(act.id, ready);
    this.plate(x, y, wide, tall, look, load.count ? 0 : load.part);
    const mid = y + tall / 2;
    const side = lever === "side" ? 12 : 8;
    if (lever) pointer(b, lever, x + 12 + side, mid + 1, 7, look.ink);
    const room = lever ? 12 + side * 2 : 0;
    const told = load.count > 0;
    const from = x + room + (wide - room - (told ? 28 : 0)) / 2 + 4;
    trace(b.g, strokesFor(act), from, mid, 0.72, look.ink);
    if (told) b.figure(String(load.count), x + wide, y + 32, 34, look.ink, { align: "right" });
  }
}
