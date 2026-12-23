import { BTN, NEUTRAL, type Pad, packPad } from "../sim/input.ts";

export const ACTIONS = ["up", "down", "left", "right", "shot", "melee", "jump", "search", "sub", "spShot", "spMelee", "burst", "line", "order", "pause"] as const;
export type Action = (typeof ACTIONS)[number];
export const ACTION_NAME: Record<Action, string> = {
  up: "レバー 上", down: "レバー 下", left: "レバー 左", right: "レバー 右", shot: "射撃 A", melee: "格闘 B", jump: "ジャンプ C", search: "サーチ D",
  sub: "サブ A+B", spShot: "特射 A+C", spMelee: "特格 B+C", burst: "覚醒 A+B+C", line: "綱", order: "相方への指示", pause: "ポーズ",
};

export type DeviceId = "keysA" | "keysB" | "pad0" | "pad1";
export const DEVICE_NAME: Record<DeviceId, string> = { keysA: "キーボード 左", keysB: "キーボード 右", pad0: "パッド 1", pad1: "パッド 2" };
export type Bindings = Record<DeviceId, Record<Action, string>>;

const PAD: Record<Action, string> = {
  up: "b12", down: "b13", left: "b14", right: "b15", shot: "b2", melee: "b3", jump: "b0", search: "b1", sub: "b5", spShot: "b7", spMelee: "b4", burst: "b11", line: "b6", order: "b8", pause: "b9",
};

export const defaultBindings = (): Bindings => ({
  keysA: { up: "KeyW", down: "KeyS", left: "KeyA", right: "KeyD", shot: "KeyJ", melee: "KeyK", jump: "Space", search: "KeyL", sub: "KeyU", spShot: "KeyI", spMelee: "KeyO", burst: "KeyP", line: "Semicolon", order: "KeyH", pause: "Escape" },
  keysB: { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", shot: "Numpad1", melee: "Numpad2", jump: "Numpad0", search: "Numpad3", sub: "Numpad4", spShot: "Numpad5", spMelee: "Numpad6", burst: "NumpadAdd", line: "NumpadDecimal", order: "Numpad7", pause: "NumpadEnter" },
  pad0: { ...PAD },
  pad1: { ...PAD },
});

const BITS: Partial<Record<Action, number>> = {
  shot: BTN.shot, melee: BTN.melee, jump: BTN.jump, search: BTN.search, sub: BTN.sub, spShot: BTN.spShot, spMelee: BTN.spMelee, burst: BTN.burst, line: BTN.line, order: BTN.order,
};

export function labelOf(code: string): string {
  if (code.startsWith("b")) return ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "BACK", "START", "L3", "R3", "↑", "↓", "←", "→"][Number(code.slice(1))] ?? `ボタン${Number(code.slice(1)) + 1}`;
  if (code.startsWith("x")) return `軸${code.slice(1)}`;
  if (code === "Semicolon") return ";";
  if (code === "NumpadDecimal") return "テンキー.";
  return code.replace(/^Key|^Digit/, "").replace("Numpad", "テンキー").replace("Arrow", "").replace("Space", "スペース").replace("Escape", "Esc");
}

export class Devices {
  private down = new Set<string>();
  private fresh = new Set<string>();
  private capture: ((code: string) => void) | null = null;
  private pressed = new Set<string>();
  private touched = false;
  struck = false;
  bindings: Bindings;
  lastKind: "keys" | "pad" = "keys";
  stamp = 0;

  constructor(bindings: Bindings) {
    this.bindings = bindings;
    addEventListener("keydown", (e) => {
      if (e.repeat) {
        if (this.used(e.code)) e.preventDefault();
        return;
      }
      if (this.capture) {
        e.preventDefault();
        const f = this.capture;
        this.capture = null;
        f(e.code);
        return;
      }
      this.lastKind = "keys";
      if (this.used(e.code)) e.preventDefault();
      this.down.add(e.code);
      this.fresh.add(e.code);
      this.stamp = e.timeStamp;
    });
    addEventListener("keyup", (e) => this.down.delete(e.code));
    addEventListener("blur", () => this.down.clear());
    addEventListener("pointerdown", () => (this.touched = true));
  }

  poll(): void {
    const now = new Set(this.pads().flatMap((p) => p.buttons.flatMap((b, i) => (b.pressed || b.value > 0.5 ? [`${p.index}:${i}`] : []))));
    this.struck = this.touched || this.fresh.size > 0 || [...now].some((b) => !this.pressed.has(b));
    this.pressed = now;
    this.touched = false;
  }

  private used(code: string): boolean {
    return code.startsWith("Arrow") || code === "Space" || Object.values(this.bindings.keysA).includes(code) || Object.values(this.bindings.keysB).includes(code);
  }

  pads(): Gamepad[] {
    return [...navigator.getGamepads()].filter((p): p is Gamepad => p !== null && p.connected);
  }

  private held(p: Gamepad): string[] {
    const out: string[] = [];
    p.buttons.forEach((b, i) => (b.pressed || b.value > 0.5) && out.push(`b${i}`));
    p.axes.forEach((v, i) => {
      if (i === 9 && p.mapping !== "standard") {
        const dir = Math.round((v + 1) * 3.5);
        if (v < 1.05) out.push(`x9:${dir}`);
      } else if (Math.abs(v) > 0.55) out.push(`x${i}${v > 0 ? "+" : "-"}`);
    });
    return out;
  }

  grab(kind: "keys" | "pad", index: number, done: (code: string) => void): void {
    if (kind === "keys") {
      this.capture = done;
      return;
    }
    const p = this.pads()[index];
    if (!p) return;
    const rest = this.held(p);
    const wait = (): void => {
      const q = this.pads()[index];
      const hit = q ? this.held(q).find((c) => !rest.includes(c)) : undefined;
      if (hit && this.capture === cancel) {
        this.capture = null;
        done(hit);
      }
      else if (this.capture === cancel) requestAnimationFrame(wait);
    };
    const cancel = (): void => {};
    this.capture = cancel;
    requestAnimationFrame(wait);
  }

  release(): void {
    this.capture = null;
  }

  private on(id: DeviceId, a: Action, latch: boolean): boolean {
    const code = this.bindings[id][a];
    if (id === "keysA" || id === "keysB") return this.down.has(code) || (latch && this.fresh.has(code));
    const p = this.pads()[id === "pad0" ? 0 : 1];
    if (!p) return false;
    const held = this.held(p);
    if (held.includes(code)) return true;
    const [ax, ay] = [p.axes[0] ?? 0, p.axes[1] ?? 0];
    const far = Math.hypot(ax, ay) > 0.45;
    const hat = held.find((h) => h.startsWith("x9:"));
    const dir = hat ? (Number(hat.slice(3)) / 8) * Math.PI * 2 : 0;
    const hx = hat ? Math.sin(dir) : far ? ax / Math.hypot(ax, ay) : 0;
    const hy = hat ? -Math.cos(dir) : far ? ay / Math.hypot(ax, ay) : 0;
    if (a === "left") return hx < -0.38;
    if (a === "right") return hx > 0.38;
    if (a === "up") return hy < -0.38;
    if (a === "down") return hy > 0.38;
    return false;
  }

  read(ids: readonly DeviceId[]): number {
    let btn = 0;
    let x = 0;
    let y = 0;
    for (const id of ids) {
      for (const a of ACTIONS) if (BITS[a] && this.on(id, a, true)) btn |= BITS[a]!;
      x += (this.on(id, "right", true) ? 1 : 0) - (this.on(id, "left", true) ? 1 : 0);
      y += (this.on(id, "up", true) ? 1 : 0) - (this.on(id, "down", true) ? 1 : 0);
    }
    if (!btn && !x && !y) return NEUTRAL;
    return packPad({ x: Math.sign(x) as Pad["x"], y: Math.sign(y) as Pad["y"], btn });
  }

  clearFresh(): void {
    this.fresh.clear();
  }

  menu(): Set<string> {
    const out = new Set<string>();
    for (const id of Object.keys(this.bindings) as DeviceId[]) {
      for (const a of ["up", "down", "left", "right"] as const) if (this.on(id, a, true)) out.add(a);
      if (id.startsWith("pad")) {
        if (this.on(id, "jump", false)) out.add("ok");
        if (this.on(id, "search", false)) out.add("back");
        if (this.on(id, "shot", false)) out.add("alt");
      }
      if (this.on(id, "pause", true)) out.add(id.startsWith("pad") ? "pause" : "back");
    }
    const k = (c: string): boolean => this.down.has(c) || this.fresh.has(c);
    if (k("Enter") || k("KeyJ") || k("Space")) out.add("ok");
    if (k("Backspace") || k("KeyK")) out.add("back");
    if (k("KeyU") || k("Tab")) out.add("alt");
    for (const c of [["ArrowUp", "up"], ["ArrowDown", "down"], ["ArrowLeft", "left"], ["ArrowRight", "right"]] as const) if (k(c[0])) out.add(c[1]);
    if (this.pads().some((p) => p.buttons.some((b) => b.pressed))) this.lastKind = "pad";
    return out;
  }

  paused(): boolean {
    return (Object.keys(this.bindings) as DeviceId[]).some((id) => this.on(id, "pause", true));
  }
}
