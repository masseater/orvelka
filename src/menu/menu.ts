import type { Cue, Intent, Way } from "#/controls/index.ts";

export type Tone = "move" | "ok" | "back" | "go" | "no" | "join" | "ready" | "lost";

export interface Gauge {
  at: () => number;
  set: (v: number) => void;
  steps: number;
  least?: 1;
}

export interface Pick {
  at: () => number;
  set: (n: number) => void;
  of: number;
  faces?: readonly string[];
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
  gauge?: Gauge;
  pick?: Pick;
  entry?: Entry;
  go?: boolean;
  tone?: Tone;
  off?: string;
  sure?: string;
  focus?: (byKeys: boolean) => void;
  ways?: Partial<Record<Way, string>>;
  unfolds?: true;
  looks?: true;
  more?: () => More | null;
}

export interface View {
  name: string;
  html: () => string;
  solid?: boolean;
  hud?: boolean;
}

export interface Spec {
  title: string;
  rows: Row[];
  back?: (() => void) | null;
  start?: () => void;
  heeds?: (go: Intent) => boolean;
  live?: () => string;
  enter?: () => void;
  more?: () => More | null;
  first?: string;
  lines?: () => readonly (readonly string[])[];
  view: View;
}

export interface Page {
  id: string;
  make: () => Spec;
}

export interface Frame {
  page: Page;
  at: string;
}

const AGAIN = 350;
const fitting = (text: string, letters: string): string =>
  Array.from(
    text.normalize("NFKC"),
    (c) => [c, c.toUpperCase(), c.toLowerCase()].find((x) => letters.includes(x)) ?? "",
  ).join("");
const plain = (text: string): string => text.normalize("NFC").replace(/\p{C}/gu, "");
export const turns = (r: Row): boolean => !!(r.change || r.gauge || r.pick);

export class Menu {
  private blip: (k: Tone) => void;
  private stack: Frame[] = [];
  private aim = { at: "", x: 0 };
  private deaf = -1;
  private now = 0;
  private armedAt = 0;
  private seen = "";
  private loads = 0;
  private byKeys = true;
  spec: Spec | null = null;
  at = 0;
  typing: { caret: number; was: string } | null = null;
  struck = { count: 0, at: 0 };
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
    this.stack.push({ page, at });
    this.load();
  }

  pop(): void {
    this.stack.pop();
    this.load();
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
    this.typing = null;
    this.armed = false;
    this.word = "";
    const f = this.stack.at(-1);
    this.spec = f ? f.page.make() : null;
    this.seen = this.spec?.live?.() ?? "";
    this.version++;
    if (!f || !this.spec) return;
    const { rows, first } = this.spec;
    const seek = (id?: string): number => rows.findIndex((r) => r.id === id);
    this.at = Math.max(0, seek(f.at) < 0 ? seek(first) : seek(f.at));
    this.settle();
    this.spec.enter?.();
    this.byKeys = true;
    this.row?.focus?.(true);
  }

  private settle(): void {
    const f = this.stack.at(-1)!;
    f.at = this.row?.id ?? "";
  }

  refresh(at?: string): void {
    const f = this.stack.at(-1);
    if (!f) return;
    f.at = at ?? f.at;
    const was = this.spec?.rows ?? [];
    this.spec = f.page.make();
    const { rows, first } = this.spec;
    const seek = (id?: string): number => rows.findIndex((r) => r.id === id);
    const i = seek(f.at);
    const near = was.some((r) => seek(r.id) >= 0)
      ? Math.min(this.at, rows.length - 1)
      : seek(first);
    this.at = i >= 0 ? i : Math.max(0, near);
    if (i < 0) {
      this.typing = null;
      this.armed = false;
    }
    if (!this.row?.entry) this.typing = null;
    this.settle();
    this.row?.focus?.(this.byKeys);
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

  private follow(): void {
    const live = this.spec?.live?.() ?? "";
    if (live === this.seen) return;
    this.seen = live;
    this.refresh();
  }

  feed(cues: readonly Cue[], now: number): void {
    this.now = now;
    this.follow();
    for (const c of cues) {
      if (!this.spec || now < this.deaf) return;
      if (this.spec.heeds?.(c.go) === false) {
        if (!c.again) this.blip("no");
        continue;
      }
      const was = this.loads;
      this.obey(c);
      if (this.loads !== was) return;
      this.follow();
    }
  }

  private obey({ go, again }: Cue): void {
    if (go === "up" || go === "down" || go === "left" || go === "right") {
      if (this.typing) this.spell(go);
      else if (this.spec!.lines && !(turns(this.row!) && (go === "left" || go === "right")))
        this.roam(go, again, this.spec!.lines());
      else if (go === "up" || go === "down") this.step(go === "down" ? 1 : -1, again);
      else this.turn(go === "right" ? 1 : -1, again);
    } else if (again) return;
    else if (go === "back") this.back();
    else if (go === "more") this.peek();
    else if (go === "start" && this.spec!.start && !this.typing) this.launch();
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
    if (!this.spec?.rows[i] || (i === this.at && !this.armed && !this.word)) return;
    const moved = i !== this.at;
    this.byKeys = loud;
    this.at = i;
    this.typing = null;
    this.armed = false;
    this.word = "";
    this.settle();
    if (moved) this.row!.focus?.(loud);
    if (loud) this.blip("move");
    this.version++;
  }

  private step(d: 1 | -1, again: boolean): void {
    const rows = this.spec!.rows;
    let n = this.at + d;
    if (n < 0 || n >= rows.length) {
      if (again || rows.length < 2) return;
      n = (n + rows.length) % rows.length;
    }
    this.go(n, true);
  }

  private roam(go: Way, again: boolean, lines: readonly (readonly string[])[]): void {
    const { rows } = this.spec!;
    const to = (id: string | undefined): void =>
      this.go(
        rows.findIndex((r) => r.id === id),
        true,
      );
    const { id, ways } = this.row!;
    if (ways?.[go]) return to(ways[go]);
    const y = lines.findIndex((line) => line.includes(id));
    if (y < 0) return to(lines[0]![0]);
    const line = lines[y]!;
    const x = line.indexOf(id);
    if (this.aim.at !== id) this.aim = { at: id, x: (x + 0.5) / line.length };
    const d = go === "down" || go === "right" ? 1 : -1;
    const side = go === "left" || go === "right";
    const n = side ? line.length : lines.length;
    const next = (side ? x : y) + d;
    if (n < 2 || (again && (next < 0 || next >= n))) return;
    const k = (next + n) % n;
    if (side) return to(line[k]);
    const near = lines[k]!;
    const gap = (i: number): number => Math.abs((i + 0.5) / near.length - this.aim.x);
    const best = near.reduce((b, _, i) => (gap(i) < gap(b) - 1e-9 ? i : b), 0);
    this.aim.at = near[best]!;
    to(near[best]);
  }

  private turn(d: 1 | -1, again = false): void {
    const r = this.row;
    if (!r) return;
    if (r.off && turns(r)) {
      if (again) return;
      this.blip("no");
      return this.say(r.off);
    }
    if (!turns(r)) return;
    this.armed = false;
    this.word = "";
    if (r.gauge) {
      const { at, steps, set } = r.gauge;
      const v = Math.min(steps, Math.max(0, Math.round(at() * steps) + d)) / steps;
      if (Math.abs(v - at()) < 1e-6) return;
      set(v);
    } else if (r.pick) {
      const { at, set, of } = r.pick;
      const n = at() + d;
      if (of < 2 || (again && (n < 0 || n >= of))) return;
      set((n + of) % of);
    } else if (again) return;
    else r.change!(d);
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
      this.struck = { count: this.struck.count + 1, at: this.at };
      return r.act();
    }
    if (!r.gauge && !r.looks && turns(r)) this.turn(1);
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
    if (!this.typing && i !== this.at) this.go(i, false);
  }

  pick(i: number, n: number): void {
    if (i !== this.at) this.go(i, false);
    const p = this.row?.pick;
    if (!p || n >= p.of) return this.blip("no");
    if (p.at() !== n) p.set(n);
    this.blip("move");
    this.refresh();
  }

  press(i: number, part: "row" | "less" | "more"): void {
    const came = i !== this.at;
    if (came) this.go(i, false);
    if (came && this.row?.unfolds) this.blip("move");
    else if (part !== "row") this.turn(part === "more" ? 1 : -1);
    else if (!this.row?.looks) this.ok();
    else if (came) this.blip("move");
  }

  slide(i: number, v: number): void {
    if (i !== this.at) this.go(i, false);
    const g = this.row?.gauge;
    if (!g) return;
    const cell = g.least ? Math.ceil(v * (g.steps + 1)) - 1 : Math.round(v * g.steps);
    const to = Math.min(g.steps, Math.max(0, cell)) / g.steps;
    if (Math.abs(to - g.at()) < 1e-6) return;
    g.set(to);
    this.blip("move");
    this.refresh();
  }
}
