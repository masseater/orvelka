import type { Cue, Way } from "#/controls/index.ts";

export type Tone = "move" | "ok" | "back" | "go" | "no" | "join" | "ready" | "lost";

export interface Panel {
  kind: string;
  html: string;
}

export interface Grid {
  heads?: readonly string[];
  columns: readonly (readonly number[])[];
  name: (v: number) => string;
  at: () => number;
  pick: (v: number) => void;
  done?: (v: number) => void;
  hit?: () => number | null;
}

export interface Gauge {
  at: () => number;
  set: (v: number) => void;
  steps: number;
}

export interface Entry {
  at: () => string;
  set: (v: string) => void;
  size: number;
  letters: string;
  free?: boolean;
  read?: (pasted: string) => string;
}

export interface More {
  now?: string;
  text: string;
  act: () => void;
}

export interface Row {
  id: string;
  label: string;
  sub?: string;
  value?: () => string;
  change?: (d: 1 | -1) => void;
  act?: () => void;
  table?: Grid;
  gauge?: Gauge;
  entry?: Entry;
  go?: boolean;
  tone?: Tone;
  off?: string;
  sure?: string;
  col?: number;
  head?: string;
  apart?: boolean;
  panel?: () => Panel | null;
  focus?: () => void;
  hud?: boolean;
  more?: () => More | null;
}

export interface Spec {
  title: string;
  rows: Row[];
  top?: string;
  body?: string;
  kind?: "title" | "wide" | "result" | "room";
  fine?: boolean;
  panel?: () => Panel | null;
  back?: (() => void) | null;
  backLabel?: string;
  start?: () => void;
  asking?: () => string | null;
  live?: () => string;
  enter?: () => void;
  more?: () => More | null;
  all?: string;
}

export interface Page {
  id: string;
  make: () => Spec;
}

export interface Frame {
  page: Page;
  at: string;
  cell?: Cell | null;
}

export interface Hint {
  on: "move" | "all" | "side" | "ok" | "back";
  text: string;
  key?: string;
  pad?: boolean;
}

export interface Cell {
  col: number;
  line: number;
  want: number;
  was: number;
}

const AGAIN = 350;
const flat = (t: Grid): number[] => t.columns.flat();
const fitting = (text: string, letters: string): string =>
  Array.from(
    text.normalize("NFKC"),
    (c) => [c, c.toUpperCase(), c.toLowerCase()].find((x) => letters.includes(x)) ?? "",
  ).join("");
const plain = (text: string): string => text.normalize("NFC").replace(/\p{C}/gu, "");
export const turns = (r: Row): boolean => !!(r.change || r.gauge || r.table);

export class Menu {
  private blip: (k: Tone) => void;
  private stack: Frame[] = [];
  private lane = 0;
  private deaf = -1;
  private now = 0;
  private armedAt = 0;
  private seen = "";
  private loads = 0;
  spec: Spec | null = null;
  at = 0;
  cell: Cell | null = null;
  typing: { caret: number; was: string } | null = null;
  armed = false;
  word = "";
  done = false;
  version = 0;

  constructor(blip: (k: Tone) => void) {
    this.blip = blip;
  }

  get row(): Row | undefined {
    return this.spec?.rows[this.at];
  }

  get more(): More | null {
    return (this.row?.more ?? this.spec?.more)?.() ?? null;
  }

  get page(): string | null {
    return this.stack.at(-1)?.page.id ?? null;
  }

  get path(): string[] {
    return this.stack.map((f) => f.page.id);
  }

  get loaded(): number {
    return this.loads;
  }

  put(frames: readonly (Frame | Page)[]): void {
    this.stack = frames.map((f) => ("page" in f ? { ...f } : { page: f, at: "" }));
    this.load();
  }

  take(): Frame[] {
    const s = this.stack;
    this.stack = [];
    this.load();
    return s;
  }

  open(page: Page, at = ""): void {
    const from = this.stack.at(-1);
    if (from) from.cell = this.cell;
    this.stack.push({ page, at });
    this.load();
  }

  pop(settled = false): void {
    this.stack.pop();
    this.load();
    if (!settled && this.row?.table) this.cell = this.stack.at(-1)!.cell ?? null;
  }

  to(id: string, at?: string): void {
    const k = this.stack.findIndex((f) => f.page.id === id);
    if (k < 0) return;
    this.stack.length = k + 1;
    if (at !== undefined) this.stack[k]!.at = at;
    this.load();
  }

  private load(): void {
    this.loads++;
    this.cell = null;
    this.typing = null;
    this.armed = false;
    this.word = "";
    const f = this.stack.at(-1);
    this.spec = f ? f.page.make() : null;
    this.seen = this.spec?.live?.() ?? "";
    this.version++;
    if (!f || !this.spec) return;
    const i = this.spec.rows.findIndex((r) => r.id === f.at);
    this.at = Math.max(0, i);
    this.settle();
    this.spec.enter?.();
    this.row?.focus?.();
  }

  private settle(): void {
    const f = this.stack.at(-1)!;
    f.at = this.row?.id ?? "";
    this.lane = this.row?.col ?? this.lane;
  }

  refresh(at?: string): void {
    const f = this.stack.at(-1);
    if (!f) return;
    f.at = at ?? f.at;
    this.spec = f.page.make();
    const i = this.spec.rows.findIndex((r) => r.id === f.at);
    this.at = i >= 0 ? i : Math.max(0, Math.min(this.at, this.spec.rows.length - 1));
    if (i < 0) {
      this.cell = null;
      this.typing = null;
      this.armed = false;
    }
    if (!this.row?.table) this.cell = null;
    if (!this.row?.entry) this.typing = null;
    this.settle();
    this.row?.focus?.();
    this.version++;
  }

  say(text: string, done = false): void {
    this.word = text;
    this.done = done;
    this.version++;
  }

  mute(until: number): void {
    this.deaf = until;
  }

  feed(cues: readonly Cue[], now: number): void {
    this.now = now;
    const live = this.spec?.live?.() ?? "";
    if (live !== this.seen) {
      this.seen = live;
      this.refresh();
    }
    for (const c of cues) {
      if (!this.spec || now < this.deaf) return;
      const was = this.loads;
      this.obey(c);
      if (this.loads !== was) return;
    }
  }

  private obey({ go, again }: Cue): void {
    if (go === "up" || go === "down" || go === "left" || go === "right") {
      if (this.typing) this.spell(go);
      else if (this.cell) this.browse(go, again);
      else if (go === "up" || go === "down") this.step(go === "down" ? 1 : -1, again);
      else this.turn(go === "right" ? 1 : -1, again);
    } else if (again) return;
    else if (go === "back") this.back();
    else if (go === "more") this.peek();
    else if (go === "start" && this.spec!.start && !this.cell && !this.typing) this.launch();
    else this.ok();
  }

  peek(): void {
    const { more } = this;
    if (!more || this.typing) return;
    this.blip("ok");
    more.act();
  }

  private launch(): void {
    this.blip(this.spec!.rows.find((r) => r.go)?.tone ?? "go");
    this.spec!.start!();
  }

  private go(i: number, loud: boolean): void {
    if (!this.spec?.rows[i] || (i === this.at && !this.armed && !this.word && !this.cell)) return;
    const moved = i !== this.at;
    this.at = i;
    this.cell = null;
    this.typing = null;
    this.armed = false;
    this.word = "";
    this.settle();
    if (moved) this.row!.focus?.();
    if (loud) this.blip("move");
    this.version++;
  }

  private step(d: 1 | -1, again: boolean): void {
    const rows = this.spec!.rows;
    const lane = rows.flatMap((r, i) => (r.col === undefined || r.col === this.lane ? [i] : []));
    let n = lane.indexOf(this.at) + d;
    if (n < 0 || n >= lane.length) {
      if (again || lane.length < 2) return;
      n = (n + lane.length) % lane.length;
    }
    this.go(lane[n]!, true);
  }

  private aside(d: 1 | -1): void {
    const rows = this.spec!.rows;
    const of = (c: number): number[] => rows.flatMap((r, i) => (r.col === c ? [i] : []));
    const to = of(this.row!.col! + d);
    if (to.length) this.go(to[Math.min(to.length - 1, of(this.row!.col!).indexOf(this.at))]!, true);
  }

  private turn(d: 1 | -1, again = false): void {
    const r = this.row;
    if (!r) return;
    if (r.off && turns(r)) {
      if (again) return;
      this.blip("no");
      return this.say(r.off);
    }
    if (!turns(r)) {
      if (r.col !== undefined && !again) this.aside(d);
      return;
    }
    this.cell = null;
    this.armed = false;
    this.word = "";
    if (r.gauge) {
      const { at, steps, set } = r.gauge;
      const v = Math.min(steps, Math.max(0, Math.round(at() * steps) + d)) / steps;
      if (Math.abs(v - at()) < 1e-6) return;
      set(v);
    } else if (r.table) {
      const list = flat(r.table);
      const i = list.indexOf(r.table.at()) + d;
      if (again && (i < 0 || i >= list.length)) return;
      const v = list[(i + list.length) % list.length]!;
      r.table.pick(v);
      r.table.done?.(v);
    } else if (again) return;
    else r.change!(d);
    this.blip("move");
    this.refresh();
  }

  private browse(go: Way, again: boolean): void {
    const t = this.row!.table!;
    const c = this.cell!;
    const n = go === "left" || go === "right" ? t.columns.length : t.columns[c.col]!.length;
    const d = go === "right" || go === "down" ? 1 : -1;
    const side = go === "left" || go === "right";
    const to = (side ? c.col : c.line) + d;
    if (n < 2 || (again && (to < 0 || to >= n))) return;
    const at = (to + n) % n;
    if (side) {
      c.col = at;
      c.line = Math.min(c.want, t.columns[at]!.length - 1);
    } else c.line = c.want = at;
    t.pick(t.columns[c.col]![c.line]!);
    this.blip("move");
    this.refresh();
  }

  private wrote(): void {
    this.word = "";
    this.blip("move");
    this.refresh();
  }

  private spell(go: Way): void {
    const { at, set, size, letters } = this.row!.entry!;
    const t = this.typing!;
    const text = Array.from(at());
    if (go === "left" || go === "right") {
      const to = t.caret + (go === "right" ? 1 : -1);
      if (to < 0 || to > Math.min(text.length, size - 1)) return;
      t.caret = to;
    } else {
      const now = text[t.caret] ? letters.indexOf(text[t.caret]!) : -1;
      const to =
        now < 0
          ? go === "up"
            ? 0
            : letters.length - 1
          : (now + (go === "up" ? 1 : -1) + letters.length) % letters.length;
      text[t.caret] = letters[to]!;
      set(text.join(""));
    }
    this.wrote();
  }

  private get filled(): boolean {
    const { at, size } = this.row!.entry!;
    const { caret } = this.typing!;
    return caret < Math.min(Array.from(at()).length, size - 1);
  }

  private advance(off: string): void {
    if (this.filled) return this.spell("right");
    this.blip("no");
    this.say(off);
  }

  type(key: string): void {
    const e = this.row?.entry;
    const t = this.typing;
    if (!e || !t) return;
    const text = e.at();
    if (key === "Backspace" || key === "Delete") {
      const at =
        key === "Delete" || (t.caret === e.size - 1 && text.length === e.size)
          ? t.caret
          : t.caret - 1;
      if (at < 0 || at >= text.length) return;
      e.set(text.slice(0, at) + text.slice(at + 1));
      t.caret = at;
    } else {
      const fit = fitting(key, e.letters);
      if (!fit) return this.blip("no");
      e.set(text.slice(0, t.caret) + fit + text.slice(t.caret + 1));
      t.caret = Math.min(e.size - 1, t.caret + 1);
    }
    this.wrote();
  }

  write(text: string): void {
    const e = this.row?.entry;
    const t = this.typing;
    if (!e || !t) return;
    const all = Array.from(plain(text));
    e.set(all.slice(0, e.size).join(""));
    t.caret = Math.min(e.size - 1, all.length);
    this.wrote();
  }

  paste(text: string): void {
    const rows = this.spec?.rows ?? [];
    const i = this.row?.entry ? this.at : rows.findIndex((r) => r.entry);
    const e = rows[i]?.entry;
    if (!e) return;
    const fit = Array.from(
      e.free ? plain(text).trim() : fitting(e.read?.(text) ?? text, e.letters),
    ).slice(0, e.size);
    if (!fit.length) return this.blip("no");
    this.go(i, false);
    this.typing = { caret: Math.min(e.size - 1, fit.length), was: this.typing?.was ?? e.at() };
    e.set(fit.join(""));
    this.wrote();
  }

  ok(): void {
    const r = this.row;
    if (!r) return;
    if (this.typing) {
      if (r.off) return this.advance(r.off);
      const { free, at, set } = r.entry!;
      if (free) set(at().trim());
      this.typing = null;
      this.refresh();
      this.blip("ok");
      return this.row!.act?.();
    }
    if (r.off && !r.entry) {
      this.blip("no");
      return this.say(r.off);
    }
    if (this.cell) {
      this.cell = null;
      r.table!.done?.(r.table!.at());
      this.blip("ok");
      return this.refresh();
    }
    if (r.entry) {
      const text = r.entry.at();
      this.typing = { caret: Math.min(Array.from(text).length, r.entry.size - 1), was: text };
      this.word = "";
      this.blip("ok");
      this.version++;
      return;
    }
    if (r.act) {
      if (r.sure && !this.armed) {
        this.armed = true;
        this.armedAt = this.now;
        this.blip("move");
        this.version++;
        return;
      }
      if (r.sure && this.now - this.armedAt < AGAIN) return;
      this.armed = false;
      this.blip(r.tone ?? (r.go ? "go" : "ok"));
      return r.act();
    }
    if (r.table && flat(r.table).length > 2) {
      const v = r.table.at();
      const col = Math.max(
        0,
        r.table.columns.findIndex((c) => c.includes(v)),
      );
      const line = Math.max(0, r.table.columns[col]!.indexOf(v));
      this.cell = { col, line, want: line, was: v };
      this.word = "";
      this.blip("ok");
      this.version++;
      return;
    }
    if (!r.gauge && turns(r)) this.turn(1);
  }

  back(): void {
    const s = this.spec;
    if (!s) return;
    if (this.typing) {
      this.row!.entry!.set(this.typing.was);
      this.typing = null;
      this.blip("back");
      return this.refresh();
    }
    if (this.cell) {
      const { was } = this.cell;
      this.cell = null;
      this.blip("back");
      if (this.row!.table!.at() !== was) this.row!.table!.pick(was);
      return this.refresh();
    }
    if (this.armed) {
      this.armed = false;
      this.blip("back");
      this.version++;
      return;
    }
    if (s.back === null) return;
    this.blip("back");
    if (s.back) s.back();
    else this.pop();
  }

  hover(i: number): void {
    if (!this.cell && !this.typing && i !== this.at) this.go(i, false);
  }

  press(i: number, part: "row" | "less" | "more"): void {
    if (i !== this.at) this.go(i, false);
    if (part === "row") this.ok();
    else this.turn(part === "more" ? 1 : -1);
  }

  slide(i: number, v: number): void {
    if (i !== this.at) this.go(i, false);
    const g = this.row?.gauge;
    if (!g) return;
    const to = Math.min(g.steps, Math.max(0, Math.round(v * g.steps))) / g.steps;
    if (Math.abs(to - g.at()) < 1e-6) return;
    g.set(to);
    this.blip("move");
    this.refresh();
  }

  choose(v: number): void {
    const t = this.row?.table;
    if (!t || !flat(t).includes(v)) return;
    this.cell = null;
    if (t.at() !== v) t.pick(v);
    t.done?.(v);
    this.blip("ok");
    this.refresh();
  }

  hints(): Hint[] {
    const s = this.spec;
    const r = this.row;
    if (!s) return [];
    const quit = s.asking?.();
    if (quit) return [{ on: "back", text: "やめる", key: quit }];
    if (this.typing)
      return [
        { on: "all", text: "文字と桁", pad: !!r!.entry!.free },
        ...(!r!.off
          ? [{ on: "ok" as const, text: "決める" }]
          : this.filled
            ? [{ on: "ok" as const, text: "次の桁" }]
            : []),
        { on: "back", text: "やめる" },
      ];
    if (this.cell)
      return [
        { on: "all", text: "選ぶ" },
        { on: "ok", text: "決める" },
        { on: "back", text: "やめる" },
      ];
    if (this.armed)
      return [
        { on: "ok", text: "実行する" },
        { on: "back", text: "やめる" },
      ];
    const out: Hint[] = [];
    if (s.all) out.push({ on: "all", text: s.all });
    else if (s.rows.length > 1)
      out.push({ on: r?.col !== undefined && !turns(r) ? "all" : "move", text: "選ぶ" });
    if (r?.gauge) out.push({ on: "side", text: "変える" });
    if (r && (r.entry || (!r.off && (r.act || (turns(r) && !r.gauge && !s.all)))))
      out.push({
        on: "ok",
        text: r.entry
          ? "文字を入れる"
          : r.act
            ? "決める"
            : r.table && flat(r.table).length > 2
              ? "一覧"
              : "切り替える",
      });
    if (s.back !== null) out.push({ on: "back", text: s.backLabel ?? "戻る" });
    return out;
  }
}
