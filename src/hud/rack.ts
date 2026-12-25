import {
  ALERT,
  BODY,
  GOLD,
  INK,
  RELOAD,
  SALT,
  SEA,
  SIDE,
  SIGNS,
  alpha,
  signOf,
  trace,
  type Brush,
} from "#/lettering/index.ts";
import type { Fighter, World } from "#/sim/index.ts";
import type { Lever } from "#/tuning/index.ts";
import type { Box } from "./slate.ts";
import { formsOf, stockOf, type Form, type Item, type Key, type Load, type Tab } from "./stock.ts";

type Area = readonly (readonly [number, number])[];

const WIDE = 292;
const TALL = 46;
const GAP = 5;
const TAG = 60;
const NOTCH = 12;
const EDGE = 40;
const KICK = 14;
const TABS = 74;
const LOW = 34;
const FULL = 0.999;
const CHIP = 34;
export const RACK = EDGE + WIDE + TABS;

export const LABEL: Record<Key, string> = {
  main: "A",
  sub: "A+B",
  spShot: "A+C",
  spMelee: "B+C",
  chargeShot: "溜A",
  chargeMelee: "溜B",
};
const FLAG: Record<Key, readonly Area[]> = {
  main: [],
  sub: [
    [
      [0.5, 0],
      [1, 0],
      [1, 1],
      [0.5, 1],
    ],
  ],
  spShot: [
    [
      [0, 0.5],
      [1, 0.5],
      [1, 1],
      [0, 1],
    ],
  ],
  spMelee: [
    [
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  ],
  chargeShot: [
    [
      [0, 0],
      [0.62, 0.5],
      [0, 1],
    ],
  ],
  chargeMelee: [
    [
      [0, 0],
      [0.5, 0],
      [0.5, 0.5],
      [0, 0.5],
    ],
    [
      [0.5, 0.5],
      [1, 0.5],
      [1, 1],
      [0.5, 1],
    ],
  ],
};
const POINT: Record<Lever, readonly number[]> = {
  fore: [-Math.PI / 2],
  back: [Math.PI / 2],
  side: [0, Math.PI],
};

interface Beat {
  count: number;
  shot: number;
  back: number;
}

export function pointer(
  b: Brush,
  lever: Lever,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  for (const a of POINT[lever]) {
    const at = (t: number, k: number): [number, number] => [
      x + Math.cos(a + t) * r * k + Math.cos(a) * (lever === "side" ? r * 0.75 : 0),
      y + Math.sin(a + t) * r * k,
    ];
    b.area([at(0, 1), at(2.3, 0.9), at(-2.3, 0.9)], color);
  }
}

export class Rack {
  private readonly b: Brush;
  private items: Item[] = [];
  private forms: Form[] = [];
  private left = 0;
  private total = 1;
  private readonly beats = new Map<string, Beat>();
  private frames = 0;
  private veil = 0;
  private lift = 0;
  covered = false;

  constructor(b: Brush) {
    this.b = b;
  }

  get height(): number {
    return this.items.length * (TALL + GAP) + (this.forms.length ? 40 : 0);
  }

  boxes(vw: number, vh: number): Box[] {
    const [left, top] = [vw - EDGE - WIDE, this.top(vh) - (this.forms.length ? 52 : 18)];
    const tabs = Math.max(0, ...this.items.map((q) => q.tabs.length));
    return [
      [left - KICK - 2, top, vw, vh],
      ...(tabs ? [[left - tabs * TABS - 2, top, left - KICK - 2, vh - LOW] as const] : []),
    ];
  }

  private top(vh: number): number {
    return vh - LOW - this.items.length * (TALL + GAP) + GAP;
  }

  ready(key: Key): boolean {
    return this.items.find((q) => q.line.key === key)?.ready ?? false;
  }

  asks(key: Key): boolean {
    return this.items.find((q) => q.line.key === key)?.load?.hand === "asks";
  }

  tick(w: World, me: Fighter): void {
    this.frames++;
    this.veil += ((this.covered ? 1 : 0) - this.veil) * 0.2;
    this.items = stockOf(w, me);
    const forms = formsOf(me);
    if (forms.some((f, i) => f.on !== (this.forms[i] ?? f).on)) this.lift = 1;
    this.forms = forms;
    this.lift *= 0.88;
    if (me.modeLeft > this.left) this.total = me.modeLeft;
    this.left = me.modeLeft;
    for (const { line, load, tabs } of this.items) {
      if (load) this.beat(line.act.id, load);
      for (const t of tabs) this.beat(t.tab.act.id, t.load);
    }
  }

  private beat(id: string, load: Load): void {
    const had = this.beats.get(id);
    if (!had) {
      this.beats.set(id, { count: load.count, shot: 0, back: 0 });
      return;
    }
    had.shot = load.count < had.count ? 1 : had.shot * 0.84;
    had.back = had.count < 1 && load.count > 0 ? 1 : Math.max(0, had.back - 1 / 34);
    had.count = load.count;
  }

  draw(vw: number, vh: number): void {
    const { b, items } = this;
    const right = vw - EDGE;
    const x = right - WIDE;
    let y = this.top(vh);
    this.mast(vw - EDGE + 7, y - (this.forms.length ? 48 : 14), vh);
    if (this.forms.length) this.mode(x, y - 40, right);
    for (const item of [...items].reverse()) {
      this.row(item, x, y);
      item.tabs.forEach(({ tab, load }, i) => this.tab(tab, load, x - (i + 1) * TABS, y));
      b.g.fillStyle = SALT;
      b.g.fillRect(right, y + 8, 6, 5);
      b.g.fillRect(right, y + TALL - 13, 6, 5);
      y += TALL + GAP;
    }
  }

  private mast(x: number, y: number, vh: number): void {
    const { g } = this.b;
    g.fillStyle = alpha(INK, 0.8);
    g.fillRect(x - 4, y - 2, 12, vh - y + 2);
    g.fillStyle = SALT;
    g.fillRect(x - 1, y, 5, vh - y);
  }

  private mode(x: number, y: number, right: number): void {
    const { b, forms } = this;
    const gap = 4;
    const w = (right - x - gap * (forms.length - 1)) / forms.length;
    const last = forms.findLastIndex((f) => f.on && !f.boat);
    forms.forEach((f, i) => {
      const at = x + i * (w + gap);
      const flash = f.on && this.lift > 0.3 && this.frames % 6 < 3;
      b.g.fillStyle = f.on ? (flash ? SALT : f.boat ? SEA : GOLD) : alpha(INK, 0.7);
      b.g.fillRect(at, y, w, 32);
      b.fit(f.name, at + w / 2, y + 23, 19, w - 8, f.on ? INK : alpha(SALT, 0.7), "center");
      if (i === last && this.left > 0) {
        b.g.fillStyle = alpha(INK, 0.35);
        b.g.fillRect(at, y + 27, w, 5);
        b.g.fillStyle = INK;
        b.g.fillRect(at, y + 27, w * Math.min(1, this.left / this.total), 5);
      }
    });
  }

  private flag(key: Key, x: number, y: number, w: number, h: number, live: number): void {
    const { b } = this;
    const { g } = b;
    g.save();
    b.shape([
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
      [x + NOTCH, y + h / 2],
    ]);
    g.clip();
    g.fillStyle = INK;
    g.fillRect(x, y, w, h);
    g.fillStyle = alpha(GOLD, live);
    g.fillRect(x, y, w, h);
    for (const area of FLAG[key]) {
      b.area(
        area.map(([u, v]) => [x + u * w, y + v * h] as const),
        INK,
      );
      b.area(
        area.map(([u, v]) => [x + u * w, y + v * h] as const),
        alpha(SALT, live),
      );
    }
    g.restore();
  }

  private row(item: Item, x: number, y: number): void {
    const { b } = this;
    const { g } = b;
    const { line, load, hold, out, ready } = item;
    const beat = load ? this.beats.get(line.act.id) : undefined;
    const full = hold >= FULL;
    const blink = this.frames % 12 < 6;
    const shift = full ? -KICK : 0;
    const at = x + shift;
    const fresh = beat && beat.back > 0 && Math.floor(beat.back * 6) % 2 === 1;
    const body = at + TAG + 3;
    const wide = x + WIDE - body;
    const thin = 1 - this.veil * 0.62;
    const asks = load?.hand === "asks";
    const lit = ready || asks;
    this.flag(
      line.key,
      at,
      y,
      TAG,
      TALL,
      ready ? 1 : asks ? (this.frames % 30 < 15 ? 1 : 0.5) : 0.24,
    );
    b.text(
      LABEL[line.key],
      at + TAG / 2 + 5,
      y + 31,
      line.key === "main" ? 26 : 20,
      lit ? INK : alpha(SALT, 0.85),
      "center",
      800,
      line.key.startsWith("charge") ? BODY : "Orvelka",
    );
    g.fillStyle = alpha(INK, (ready ? 0.8 : 0.62) * thin);
    g.fillRect(body, y, wide, TALL);
    const fill: [number, string, string] | null =
      hold > 0.02
        ? [hold, ready ? (full && blink ? SALT : GOLD) : alpha(SALT, 0.5), INK]
        : out
          ? [out.left / out.total, SIDE[0], INK]
          : load && !ready
            ? [load.part, alpha(SALT, 0.3), SALT]
            : null;
    if (fresh) {
      g.fillStyle = SALT;
      g.fillRect(body, y, wide, TALL);
    } else if (fill) {
      g.fillStyle = fill[1];
      g.fillRect(body, y, wide * fill[0], TALL);
    }
    const many = out && out.n > 1 ? out.n : 0;
    const tail = load ? (load.max > 9 ? 60 : 38) : 12;
    const paint = (color: string, dim: string): void => {
      trace(
        g,
        load?.hand ? RELOAD : SIGNS[signOf(line.act)],
        body + 24,
        y + TALL / 2 - 1,
        0.86,
        asks ? GOLD : dim,
        load?.hand === "fills" ? load.part * Math.PI * 4 : 0,
      );
      const room = wide - 47 - tail - (many ? CHIP + 4 : 0) - line.levers.length * 17;
      const long = b.fit(
        load?.hand ? "装填" : line.act.label,
        body + 45,
        y + 29,
        19,
        room,
        asks ? GOLD : dim,
      );
      line.levers.forEach((lever, i) =>
        pointer(b, lever, body + 45 + long + 14 + i * 17, y + 22, 7, dim),
      );
      if (load) {
        const size = 40 * (1 + (beat?.shot ?? 0) * 0.22);
        b.text(String(load.count), x + WIDE - 9, y + 35 + (size - 40) * 0.3, size, color, "right");
      }
    };
    const plain = ready ? SALT : alpha(SALT, 0.62);
    if (fresh) paint(INK, INK);
    else if (fill) {
      const cut = body + wide * fill[0];
      b.part(body, y - 8, cut - body, TALL + 16, () =>
        paint(fill[2] === INK ? INK : ALERT, fill[2]),
      );
      b.part(cut, y - 8, x + WIDE - cut, TALL + 16, () => paint(ready ? SALT : ALERT, plain));
    } else paint(ready ? SALT : ALERT, plain);
    if (load && load.max > 1)
      this.pips(
        load,
        body + 46,
        y + TALL - 8,
        wide - 46 - 62,
        fill && fill[2] === INK ? INK : SALT,
      );
    if (many) {
      const edge = x + WIDE - tail - CHIP;
      g.fillStyle = SIDE[0];
      g.fillRect(edge, y + 10, CHIP, 23);
      b.text(`×${many}`, edge + CHIP / 2, y + 28, 20, INK, "center");
    }
  }

  private pips(load: Load, x: number, y: number, w: number, color: string): void {
    const { g } = this.b;
    const bar = (a: number, k: number, tint: string): void => {
      g.fillStyle = tint;
      g.fillRect(x + a, y, k, 4);
    };
    if (load.max > 8 || !load.each) {
      bar(0, w, alpha(color, 0.22));
      bar(
        0,
        w * (load.each || load.count < 1 ? load.part : load.count / load.max),
        alpha(color, 0.85),
      );
      return;
    }
    const step = w / load.max;
    for (let i = 0; i < load.max; i++) {
      bar(i * step, step - 3, alpha(color, 0.22));
      if (i < load.count) bar(i * step, step - 3, color);
      else if (i === load.count) bar(i * step, (step - 3) * load.part, alpha(color, 0.6));
    }
  }

  private tab(tab: Tab, load: Load, x: number, y: number): void {
    const { b } = this;
    const { g } = b;
    const ready = load.count > 0;
    const beat = this.beats.get(tab.act.id);
    const fresh = beat && beat.back > 0 && Math.floor(beat.back * 6) % 2 === 1;
    const thin = 1 - this.veil * 0.62;
    const w = 68;
    const h = 36;
    const top = y + TALL - h;
    const color = fresh ? INK : ready ? SALT : alpha(SALT, 0.55);
    g.fillStyle = fresh ? SALT : alpha(INK, (ready ? 0.76 : 0.56) * thin);
    g.fillRect(x, top, w, h);
    if (!ready) {
      g.fillStyle = alpha(SALT, 0.3);
      g.fillRect(x, top, w * load.part, h);
    }
    g.fillStyle = alpha(SALT, 0.7);
    g.fillRect(x + w, top + h / 2 - 1.5, 6, 3);
    trace(g, SIGNS[signOf(tab.act)], x + 20, top + h / 2, 0.66, color);
    b.text(
      String(load.count),
      x + w - 7,
      top + 28,
      28,
      fresh ? INK : ready ? SALT : ALERT,
      "right",
    );
    if (tab.lever) pointer(b, tab.lever, x + (tab.lever === "side" ? 14 : 12), top - 7, 6.4, GOLD);
  }
}
