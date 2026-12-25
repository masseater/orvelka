import { BTN, NEUTRAL, packPad, type Pad } from "#/sim/index.ts";
import { words } from "#/words.ts";
import { buttonName, capName, keyName, learnKey, makeOf, type Make } from "./keynames.ts";
import type { Knock } from "./rumble.ts";

export const ACTIONS = [
  "up",
  "down",
  "left",
  "right",
  "shot",
  "melee",
  "jump",
  "search",
  "sub",
  "spShot",
  "spMelee",
  "burst",
  "order",
  "pause",
] as const;
export type Action = (typeof ACTIONS)[number];
export const ACTION_NAME: Record<Action, string> = words(
  {
    up: "レバー 上",
    down: "レバー 下",
    left: "レバー 左",
    right: "レバー 右",
    shot: "射撃 A",
    melee: "格闘 B",
    jump: "ジャンプ C",
    search: "サーチ D",
    sub: "サブ A+B",
    spShot: "特射 A+C",
    spMelee: "特格 B+C",
    burst: "覚醒 A+B+C",
    order: "相方への指示",
    pause: "ポーズ",
  },
  {
    up: "Move up",
    down: "Move down",
    left: "Move left",
    right: "Move right",
    shot: "Shot A",
    melee: "Melee B",
    jump: "Jump C",
    search: "Search D",
    sub: "Sub A+B",
    spShot: "SP shot A+C",
    spMelee: "SP melee B+C",
    burst: "Burst A+B+C",
    order: "Order partner",
    pause: "Pause",
  },
);
const LEVER: ReadonlySet<Action> = new Set(["up", "down", "left", "right"]);

export type DeviceId = "keysA" | "keysB" | "pad0" | "pad1";
export const DEVICES: readonly DeviceId[] = ["keysA", "keysB", "pad0", "pad1"];
const CALLED = words(
  {
    pad0: "パッド 1",
    pad1: "パッド 2",
    keysA: "キーボード 1",
    keysB: "キーボード 2",
    arrows: "矢印",
    numpad: "テンキー",
    and: "と",
    nameless: "名前の無いパッド",
  },
  {
    pad0: "Pad 1",
    pad1: "Pad 2",
    keysA: "Keyboard 1",
    keysB: "Keyboard 2",
    arrows: "Arrows",
    numpad: "Numpad",
    and: " + ",
    nameless: "Nameless pad",
  },
);
export type Bindings = Record<DeviceId, Record<Action, string>>;
export const isPad = (id: DeviceId): boolean => id === "pad0" || id === "pad1";

const PAD: Record<Action, string> = {
  up: "b12",
  down: "b13",
  left: "b14",
  right: "b15",
  shot: "b2",
  melee: "b3",
  jump: "b0",
  search: "b1",
  sub: "b5",
  spShot: "b7",
  spMelee: "b4",
  burst: "b6",
  order: "b8",
  pause: "b9",
};

export const defaultBindings = (): Bindings => ({
  keysA: {
    up: "KeyW",
    down: "KeyS",
    left: "KeyA",
    right: "KeyD",
    shot: "KeyJ",
    melee: "KeyK",
    jump: "Space",
    search: "KeyL",
    sub: "KeyU",
    spShot: "KeyI",
    spMelee: "KeyO",
    burst: "KeyP",
    order: "KeyH",
    pause: "Escape",
  },
  keysB: {
    up: "ArrowUp",
    down: "ArrowDown",
    left: "ArrowLeft",
    right: "ArrowRight",
    shot: "Numpad1",
    melee: "Numpad2",
    jump: "Numpad0",
    search: "Numpad3",
    sub: "Numpad4",
    spShot: "Numpad5",
    spMelee: "Numpad6",
    burst: "NumpadAdd",
    order: "Numpad7",
    pause: "NumpadEnter",
  },
  pad0: { ...PAD },
  pad1: { ...PAD },
});

export function assign(set: Record<Action, string>, action: Action, code: string): Action | null {
  const other = ACTIONS.find((a) => a !== action && set[a] === code) ?? null;
  if (other) set[other] = set[action] === "Escape" ? "" : set[action];
  set[action] = code;
  return other;
}

const CHORDS: Partial<Record<Action, readonly ("shot" | "melee" | "jump")[]>> = {
  sub: ["shot", "melee"],
  spShot: ["shot", "jump"],
  spMelee: ["melee", "jump"],
  burst: ["shot", "melee", "jump"],
};

const BITS: Partial<Record<Action, number>> = {
  shot: BTN.shot,
  melee: BTN.melee,
  jump: BTN.jump,
  search: BTN.search,
  sub: BTN.sub,
  spShot: BTN.spShot,
  spMelee: BTN.spMelee,
  burst: BTN.burst,
  order: BTN.order,
};

export type Way = "up" | "down" | "left" | "right";
export type Intent = Way | "ok" | "back" | "start" | "more";
export interface Cue {
  go: Intent;
  again: boolean;
}

const FIXED: Record<string, Intent> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Enter: "ok",
  NumpadEnter: "ok",
  Escape: "back",
  Backspace: "back",
};
const MEANS: Partial<Record<Action, Intent>> = {
  up: "up",
  down: "down",
  left: "left",
  right: "right",
  shot: "ok",
  jump: "ok",
  melee: "back",
  pause: "back",
  search: "more",
};
const BUTTONS: Readonly<Record<string, Intent>> = { b0: "ok", b1: "back", b3: "more", b9: "start" };
const SWAPPED: Readonly<Record<string, Intent>> = { ...BUTTONS, b0: "back", b1: "ok" };
const FIRST = 380;
const EACH = 80;

export interface PadLike {
  readonly id: string;
  readonly index: number;
  readonly connected: boolean;
  readonly mapping: string;
  readonly axes: readonly number[];
  readonly buttons: readonly { readonly pressed: boolean; readonly value: number }[];
  readonly vibrationActuator?: Motor | null;
}
interface Motor {
  playEffect(
    kind: "dual-rumble",
    how: { duration: number; strongMagnitude: number; weakMagnitude: number },
  ): Promise<unknown>;
}
export interface KeyPress {
  code: string;
  key: string;
  repeat: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  isComposing?: boolean;
  keyCode?: number;
  timeStamp: number;
  clipboardData?: { getData(kind: string): string } | null;
  preventDefault(): void;
}
export interface Port {
  listen(
    type: "keydown" | "keyup" | "blur" | "pointerdown" | "paste",
    f: (e: KeyPress) => void,
  ): void;
  pads(): readonly (PadLike | null)[];
  readonly motors?: boolean;
}

const browser: Port = {
  motors: "vibrationActuator" in (globalThis.Gamepad?.prototype ?? {}),
  listen: (type, f) => addEventListener(type, f as unknown as EventListener),
  pads: () => {
    try {
      return navigator.getGamepads?.() ?? [];
    } catch {
      return [];
    }
  },
};

export type Refusal = "cancel" | "late" | "lost" | "barred";
interface Ask {
  id: DeviceId;
  action: Action;
  done: (code: string) => void;
  fail: (why: Refusal) => void;
  until: number;
  rest: Set<string> | null;
}
interface Held {
  pad: PadLike;
  codes: Set<string>;
  x: number;
  y: number;
  way: Way | null;
}

const letterOf = ({ key, code }: KeyPress): string | undefined =>
  key.length === 1 || key === "Backspace" || key === "Delete"
    ? key
    : /^(?:Key|Digit|Numpad)([A-Z\d])$/.exec(code)?.[1];
export const barred = (code: string): boolean =>
  /^(Control|Meta|F\d|OS|Fn|ContextMenu|PrintScreen)/.test(code) || code === "";

function codesOf(p: PadLike): Set<string> {
  const out = new Set<string>();
  p.buttons.forEach((b, i) => (b.pressed || b.value > 0.5) && out.add(`b${i}`));
  p.axes.forEach((v, i) => {
    if (i === 9 && p.mapping !== "standard") {
      if (v < 1.05) out.add(`x9:${Math.round((v + 1) * 3.5)}`);
    } else if (Math.abs(v) > 0.55) out.add(`x${i}${v > 0 ? "+" : "-"}`);
  });
  return out;
}

function stickOf(p: PadLike, codes: ReadonlySet<string>): [number, number] {
  const hat = [...codes].find((c) => c.startsWith("x9:"));
  if (hat) {
    const a = (Number(hat.slice(3)) / 8) * Math.PI * 2;
    return [Math.sin(a), -Math.cos(a)];
  }
  const [x, y] = [p.axes[0] ?? 0, p.axes[1] ?? 0];
  return Math.hypot(x, y) > 0.45 ? [x, y] : [0, 0];
}

function wayOf(
  codes: ReadonlySet<string>,
  [sx, sy]: [number, number],
  was: Way | null,
): Way | null {
  const digital = (n: number): number => (codes.has(`b${n}`) ? 1 : 0);
  const x = digital(15) - digital(14) || sx;
  const y = digital(13) - digital(12) || sy;
  const [ax, ay] = [Math.abs(x), Math.abs(y)];
  if (Math.max(ax, ay) < (was ? 0.4 : 0.55)) return null;
  const h: Way = x > 0 ? "right" : "left";
  const v: Way = y > 0 ? "down" : "up";
  if (was && (was === h || was === v) && Math.min(ax, ay) > Math.max(ax, ay) * 0.75) return was;
  return ax > ay ? h : v;
}

export interface Prompt {
  kind: "keys" | "pad";
  move: string;
  side: string;
  ok: string;
  back: string;
  start: string;
  more: string;
}

export class Devices {
  private port: Port;
  private keys = new Set<string>();
  private fresh = new Set<string>();
  private muted = new Set<string>();
  private taps: string[] = [];
  private pending: Cue[] = [];
  private edges = new Set<string>();
  private run: { from: string; go: Way; next: number } | null = null;
  private pads = new Map<number, Held>();
  private seats: [number | null, number | null] = [null, null];
  private left: [string, string] = ["", ""];
  private asking: Ask | null = null;
  private poked = false;
  private now = 0;
  private lastPad = -1;
  bindings: Bindings;
  lastKind: "keys" | "pad" = "keys";
  stamp = 0;
  struck = false;
  cues: readonly Cue[] = [];
  lost: readonly DeviceId[] = [];
  touch: () => void = () => undefined;
  sink: ((letter: string) => void) | null = null;
  writing = false;
  paste: (text: string) => void = () => undefined;
  away = false;
  force = 1;

  constructor(bindings: Bindings, port: Port = browser) {
    this.port = port;
    this.bindings = bindings;
    port.listen("keydown", (e) => this.press(e));
    port.listen("keyup", (e) => {
      this.keys.delete(e.code);
      this.muted.delete(e.code);
      if (this.run?.from === e.code) this.run = null;
      if (e.code.startsWith("Meta")) this.forget();
    });
    port.listen("blur", () => {
      this.forget();
      this.refuse("cancel");
    });
    port.listen("paste", (e) => this.writing || this.paste(e.clipboardData?.getData("text") ?? ""));
    port.listen("pointerdown", () => {
      this.poked = true;
      this.touch();
    });
  }

  private forget(): void {
    this.keys.clear();
    this.fresh.clear();
    this.muted.clear();
    this.run = null;
  }

  private bound(code: string): boolean {
    return ACTIONS.some((a) => this.bindings.keysA[a] === code || this.bindings.keysB[a] === code);
  }

  private write(e: KeyPress): void {
    this.touch();
    this.lastKind = "keys";
    if (e.isComposing || e.keyCode === 229) return;
    const go: Intent | null = e.key === "Enter" ? "ok" : e.key === "Escape" ? "back" : null;
    if (!go && e.key !== "Tab") return;
    e.preventDefault();
    if (go && !e.repeat) this.pending.push({ go, again: false });
  }

  private press(e: KeyPress): void {
    if (this.writing) return this.write(e);
    const alt =
      e.altKey &&
      !(e.code.startsWith("Alt") && this.bound(e.code)) &&
      !this.bound("AltLeft") &&
      !this.bound("AltRight");
    if (e.ctrlKey || e.metaKey || alt || /^F\d/.test(e.code)) {
      if (this.asking && !e.repeat && !isPad(this.asking.id) && barred(e.code))
        this.refuse("barred");
      return;
    }
    e.preventDefault();
    const letter = this.sink && letterOf(e);
    if (letter || (this.sink && e.code === "Tab")) {
      this.touch();
      this.lastKind = "keys";
      if (letter) this.sink!(letter);
      return;
    }
    if (e.repeat) return;
    this.touch();
    if (!e.shiftKey) learnKey(e.code, e.key ?? "");
    this.keys.add(e.code);
    this.stamp = e.timeStamp;
    const ask = this.asking;
    if (ask) {
      this.muted.add(e.code);
      if (e.code === "Escape" && (isPad(ask.id) || ask.action !== "pause")) this.refuse("cancel");
      else if (!isPad(ask.id) && barred(e.code)) this.refuse("barred");
      else if (!isPad(ask.id)) this.grant(e.code);
      return;
    }
    this.lastKind = "keys";
    this.fresh.add(e.code);
    this.taps.push(e.code);
    const go = this.meaning(e);
    if (!go) return;
    this.pending.push({ go, again: false });
    if (go === "up" || go === "down" || go === "left" || go === "right")
      this.run = { from: e.code, go, next: Infinity };
  }

  private meaning(e: KeyPress): Intent | null {
    if (e.code === "Tab") return e.shiftKey ? "up" : "down";
    const fixed = FIXED[e.code];
    if (fixed) return fixed;
    for (const id of ["keysA", "keysB"] as const)
      for (const a of ACTIONS) if (this.bindings[id][a] === e.code && MEANS[a]) return MEANS[a];
    return e.code === "Space" ? "ok" : null;
  }

  poll(now: number): void {
    this.now = now;
    const edges = new Set(this.taps);
    const cues = this.pending;
    this.taps = [];
    this.pending = [];
    this.lost = [];
    this.scan(edges, cues);
    this.edges = edges;
    this.struck = this.poked || [...edges].some((c) => !c.includes("/x"));
    this.poked = false;
    const r = this.run;
    if (r && r.next === Infinity) r.next = now + FIRST;
    else if (r && now >= r.next) {
      cues.push({ go: r.go, again: true });
      r.next = r.next + EACH > now ? r.next + EACH : now + EACH;
    }
    this.cues = this.asking ? [] : cues;
    this.wait(now);
  }

  private scan(edges: Set<string>, cues: Cue[]): void {
    const seen = new Set<number>();
    for (const pad of this.port.pads()) {
      if (!pad?.connected) continue;
      const i = pad.index;
      seen.add(i);
      const was = this.pads.get(i);
      const codes = codesOf(pad);
      const stick = stickOf(pad, codes);
      const way = wayOf(codes, stick, was?.way ?? null);
      const far = Math.hypot(...stick) || 1;
      this.pads.set(i, { pad, codes, x: stick[0] / far, y: stick[1] / far, way });
      const hits = [...codes].filter((c) => !was?.codes.has(c) && (was || c[0] === "b"));
      for (const c of was?.codes ?? []) if (!codes.has(c)) this.muted.delete(`${i}/${c}`);
      for (const c of hits) {
        edges.add(`${i}/${c}`);
        this.fresh.add(`${i}/${c}`);
      }
      const from = `pad${i}`;
      if (hits.some((c) => c[0] === "b") || (way && way !== was?.way)) {
        this.lastKind = "pad";
        this.lastPad = i;
      }
      if (hits.some((c) => c[0] === "b")) {
        this.sit(i, pad.id);
        this.touch();
        const fixed = makeOf(pad.id, pad.mapping) === "nintendo" ? SWAPPED : BUTTONS;
        const { shot } = this.bindings[this.seats[1] === i ? "pad1" : "pad0"];
        for (const c of hits) {
          const go = fixed[c] ?? (c === shot ? "ok" : null);
          if (go) cues.push({ go, again: false });
        }
      }
      if (way !== (was?.way ?? null)) {
        if (way) {
          cues.push({ go: way, again: false });
          this.run = { from, go: way, next: this.now + FIRST };
        } else if (this.run?.from === from) this.run = null;
      }
    }
    for (const i of Array.from(this.pads.keys())) if (!seen.has(i)) this.leave(i);
  }

  private sit(i: number, id: string): void {
    if (this.seats.includes(i)) return;
    const own = this.seats.findIndex((s, k) => s === null && this.left[k] === id);
    const at = own >= 0 ? own : this.seats.indexOf(null);
    if (at >= 0) this.seats[at] = i;
  }

  private leave(i: number): void {
    const k = this.seats.indexOf(i);
    if (k >= 0) {
      this.left[k] = this.pads.get(i)!.pad.id;
      this.seats[k] = null;
      this.lost = [...this.lost, k ? "pad1" : "pad0"];
    }
    this.pads.delete(i);
    for (const set of [this.muted, this.fresh])
      for (const c of set) if (c.startsWith(`${i}/`)) set.delete(c);
    if (this.run?.from === `pad${i}`) this.run = null;
  }

  private seat(id: DeviceId): Held | undefined {
    const i = this.seats[id === "pad0" ? 0 : 1];
    return i === null ? undefined : this.pads.get(i);
  }

  ready(id: DeviceId): boolean {
    return !isPad(id) || this.seat(id) !== undefined;
  }

  last(): DeviceId | null {
    if (this.lastKind === "keys") return "keysA";
    const k = this.seats.indexOf(this.lastPad);
    return k < 0 ? null : k ? "pad1" : "pad0";
  }

  get shakes(): boolean {
    return this.port.motors === true;
  }

  shake(ids: readonly DeviceId[], { strong, weak, ms }: Knock): void {
    if (!this.force) return;
    const last = this.lastKind === "pad" ? this.last() : null;
    for (const id of ids.every(isPad) ? ids : ids.filter((d) => d === last)) {
      void this.seat(id)
        ?.pad.vibrationActuator?.playEffect("dual-rumble", {
          duration: ms,
          strongMagnitude: strong * this.force,
          weakMagnitude: weak * this.force,
        })
        .catch(() => undefined);
    }
  }

  hush(): void {
    const levers = (id: DeviceId): Set<string> =>
      new Set([...LEVER].map((a) => this.bindings[id][a]));
    const own = new Set([...levers("keysA"), ...levers("keysB")]);
    for (const c of this.keys) if (!own.has(c)) this.muted.add(c);
    for (const [i, h] of this.pads) {
      const id = this.seats[1] === i ? "pad1" : "pad0";
      const free = levers(id);
      for (const c of h.codes)
        if (!free.has(c) && !c.startsWith("x9") && !/^x[01][+-]/.test(c))
          this.muted.add(`${i}/${c}`);
    }
    this.fresh.clear();
    this.pending = [];
    this.cues = [];
    this.run = null;
  }

  settle(): void {
    this.fresh.clear();
  }

  hit(a: Action): boolean {
    for (const id of ["keysA", "keysB"] as const) {
      const c = this.bindings[id][a];
      if (
        c &&
        this.edges.has(c) &&
        (id === "keysA" || !ACTIONS.some((x) => x !== a && this.bindings.keysA[x] === c))
      )
        return true;
    }
    for (const [i] of this.pads) {
      const set = this.bindings[this.seats[1] === i ? "pad1" : "pad0"];
      if (set[a] && this.edges.has(`${i}/${set[a]}`)) return true;
      if (a === "pause" && this.edges.has(`${i}/b9`) && !ACTIONS.some((x) => set[x] === "b9"))
        return true;
    }
    return a === "pause" && this.edges.has("Escape");
  }

  tapped(code: string): boolean {
    return this.edges.has(code) && !this.bound(code);
  }

  get marked(): boolean {
    return (
      this.tapped("KeyM") ||
      [...this.pads.keys()].some(
        (i) =>
          this.edges.has(`${i}/b11`) &&
          !Object.values(this.bindings[this.seats[1] === i ? "pad1" : "pad0"]).includes("b11"),
      )
    );
  }

  private on(id: DeviceId, a: Action, shadow: ReadonlySet<string> | null): boolean {
    const code = this.bindings[id][a];
    if (!isPad(id))
      return (
        code !== "" &&
        !this.muted.has(code) &&
        !shadow?.has(code) &&
        (this.keys.has(code) || this.fresh.has(code))
      );
    const s = this.seat(id);
    if (!s) return false;
    const key = `${s.pad.index}/${code}`;
    if (code && !this.muted.has(key) && (s.codes.has(code) || this.fresh.has(key))) return true;
    return a === "left"
      ? s.x < -0.38
      : a === "right"
        ? s.x > 0.38
        : a === "up"
          ? s.y < -0.38
          : a === "down"
            ? s.y > 0.38
            : false;
  }

  read(ids: readonly DeviceId[]): number {
    if (this.away) return NEUTRAL;
    const shadow =
      ids.includes("keysA") && ids.includes("keysB")
        ? new Set(ACTIONS.map((a) => this.bindings.keysA[a]))
        : null;
    let btn = 0;
    let x = 0;
    let y = 0;
    for (const id of ids) {
      const over = id === "keysB" ? shadow : null;
      const on = (a: Action): number => (this.on(id, a, over) ? 1 : 0);
      for (const a of ACTIONS) if (BITS[a] && on(a)) btn |= BITS[a]!;
      x += on("right") - on("left");
      y += on("up") - on("down");
    }
    if (!btn && !x && !y) return NEUTRAL;
    return packPad({ x: Math.sign(x) as Pad["x"], y: Math.sign(y) as Pad["y"], btn });
  }

  ask(
    id: DeviceId,
    action: Action,
    done: (code: string) => void,
    fail: (why: Refusal) => void,
    wait = 10000,
  ): void {
    this.refuse("cancel");
    this.hush();
    this.asking = { id, action, done, fail, until: this.now + wait, rest: null };
  }

  get waiting(): { action: Action; left: number } | null {
    return (
      this.asking && {
        action: this.asking.action,
        left: Math.max(0, Math.ceil((this.asking.until - this.now) / 1000)),
      }
    );
  }

  refuse(why: Refusal): void {
    const a = this.asking;
    this.asking = null;
    a?.fail(why);
  }

  private grant(code: string): void {
    const a = this.asking!;
    this.asking = null;
    a.done(code);
  }

  private wait(now: number): void {
    const a = this.asking;
    if (!a) return;
    if (now >= a.until) return this.refuse("late");
    if (!isPad(a.id)) return;
    const s = this.seat(a.id);
    if (!s) return this.refuse("lost");
    a.rest ??= new Set(s.codes);
    for (const c of a.rest) if (!s.codes.has(c)) a.rest.delete(c);
    const near = LEVER.has(a.action);
    const code = [...s.codes].find(
      (c) =>
        !a.rest!.has(c) &&
        (near || !(c.startsWith("x9:") || (s.pad.mapping === "standard" && /^x[01][+-]/.test(c)))),
    );
    if (!code) return;
    for (const c of s.codes) this.muted.add(`${s.pad.index}/${c}`);
    this.grant(code);
  }

  makeOf(id: DeviceId): Make {
    const p = (isPad(id) && this.seat(id)?.pad) || this.pads.get(this.lastPad)?.pad;
    return p ? makeOf(p.id, p.mapping) : "xbox";
  }

  label(id: DeviceId, a: Action): string {
    const code = this.bindings[id][a];
    return isPad(id) ? buttonName(code, this.makeOf(id)) : keyName(code);
  }

  cap(id: DeviceId, a: Action): string {
    const { [a]: code, shot, melee, jump } = this.bindings[id];
    const [make, both] = [this.makeOf(id), CHORDS[a]];
    if (code || !both) return code && capName(code, make);
    const of = { shot, melee, jump };
    return both.map((q) => capName(of[q], make)).join("+");
  }

  called(id: DeviceId): string {
    if (isPad(id)) return CALLED[id];
    const set = this.bindings[id];
    const lever = [set.up, set.left, set.down, set.right];
    const on = (codes: readonly string[], block: string) => codes.every((c) => c.startsWith(block));
    const caps = lever.map(keyName);
    const moves = on(lever, "Arrow")
      ? CALLED.arrows
      : on(lever, "Numpad")
        ? CALLED.numpad
        : caps.every((c) => c.length === 1)
          ? caps.join("")
          : CALLED[id];
    const strikes = on([set.shot, set.melee, set.jump], "Numpad") ? [CALLED.numpad] : [];
    return [...new Set([moves, ...strikes])].join(CALLED.and);
  }

  padName(id: DeviceId): string {
    const s = this.seat(id);
    return s
      ? s.pad.id
          .replace(/\s*\((STANDARD|XInput|Vendor).*$/i, "")
          .replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, "")
          .trim() || CALLED.nameless
      : "";
  }

  prompt(): Prompt {
    if (this.lastKind === "keys")
      return {
        kind: "keys",
        move: "↑↓",
        side: "←→",
        ok: "Enter",
        back: "Esc",
        start: "",
        more: this.label("keysA", "search"),
      };
    const p = this.pads.get(this.lastPad)?.pad;
    const make = p ? makeOf(p.id, p.mapping) : "xbox";
    const [ok, back] = make === "nintendo" ? ["b1", "b0"] : ["b0", "b1"];
    return {
      kind: "pad",
      move: "↑↓",
      side: "←→",
      ok: buttonName(ok, make),
      back: buttonName(back, make),
      start: buttonName("b9", make),
      more: buttonName("b3", make),
    };
  }
}
