import type { Action } from "#/controls/index.ts";
import { capLong } from "#/hud/index.ts";
import { INK, LEAN, SALT, SEA, alpha, type Brush } from "#/lettering/index.ts";
import { BTN, gripped, type Fighter } from "#/sim/index.ts";
import { words } from "#/words.ts";

export type Stick = "any" | "fore" | "back" | "side" | "guard" | "off";
export interface Beat {
  when?: string;
  stick?: Stick;
  keys?: readonly Action[];
  how?: "twice" | "free";
  hold?: number;
}

const HOW = words({ twice: "×2", free: "離す" }, { twice: "×2", free: "RELEASE" });
export { HOW };

type Arrow = readonly [x: number, y: number, turn: number, size: number];
const [UP, RIGHT, DOWN, LEFT] = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
const ARROWS: Record<Stick, readonly Arrow[]> = {
  any: [
    [0, -1.15, UP, 0.62],
    [1.15, 0, RIGHT, 0.62],
    [0, 1.15, DOWN, 0.62],
    [-1.15, 0, LEFT, 0.62],
  ],
  fore: [[0, 0.15, UP, 1.35]],
  back: [[0, -0.15, DOWN, 1.35]],
  side: [
    [-0.95, 0, LEFT, 0.95],
    [0.95, 0, RIGHT, 0.95],
  ],
  guard: [
    [-0.95, -0.1, DOWN, 0.9],
    [0.95, 0.1, UP, 0.9],
  ],
  off: [
    [0, -1.3, DOWN, 0.62],
    [1.3, 0, LEFT, 0.62],
    [0, 1.3, UP, 0.62],
    [-1.3, 0, RIGHT, 0.62],
  ],
};
type Point = readonly [number, number];
export const arrowsOf = (stick: Stick): readonly (readonly Point[])[] =>
  ARROWS[stick].map(([x, y, turn, size]) =>
    [0, 2.3, -2.3].map((t): Point => {
      const far = size * (t ? 0.95 : 1.05);
      return [x + Math.cos(turn + t) * far, y + Math.sin(turn + t) * far];
    }),
  );

const THREE = BTN.shot | BTN.melee | BTN.jump;
const down = (held: number, a: Action): boolean => {
  const btn = held & BTN.burst ? held | THREE : held;
  return a === "jump"
    ? (btn & BTN.jump) !== 0
    : a === "search"
      ? (btn & BTN.search) !== 0
      : a === "sub" || a === "spShot" || a === "spMelee"
        ? gripped(btn, a)
        : a === "shot"
          ? gripped(btn, "main")
          : a === "melee" && gripped(btn, "melee");
};
const leans = (stick: Stick | undefined, x: number, y: number): boolean =>
  !stick ||
  (stick === "off"
    ? !x && !y
    : stick === "side"
      ? x !== 0
      : stick === "fore"
        ? y > 0
        : stick === "back"
          ? y < 0
          : x !== 0 || y !== 0);

const TWICE = 30;
const DIP = 14;
const FORGET = 150;
const SHOWN = 40;

interface Pad {
  btn: number;
  x: number;
  y: number;
}

class Watch {
  private held = 0;
  private once = -FORGET;
  private readonly beat: Beat | undefined;

  constructor(beat: Beat | undefined) {
    this.beat = beat;
  }

  private twice(on: boolean, clock: number): boolean {
    if (!on) return false;
    const second = clock - this.once < TWICE;
    this.once = clock;
    return second;
  }

  met({ btn, x, y }: Pad, was: Pad, clock: number, dip: number): boolean {
    if (!this.beat) return false;
    const { stick, keys, how, hold } = this.beat;
    if (!keys) {
      if (stick === "guard") return y > 0 && clock - dip < DIP;
      const leant = !!stick && (x !== 0 || y !== 0) && !was.x && !was.y;
      return how === "twice" ? this.twice(leant, clock) : leant;
    }
    const on = keys.every((a) => down(btn, a));
    const before = keys.every((a) => down(was.btn, a));
    if (how === "free") return before && !on;
    const fresh = on && !before && leans(stick, x, y);
    if (hold) {
      this.held = fresh || (on && this.held) ? this.held + 1 : 0;
      return this.held === hold;
    }
    return how === "twice" ? this.twice(fresh, clock) : fresh;
  }
}

export class Steps {
  at = 0;
  private readonly goal: readonly Beat[];
  private here: Watch;
  private first: Watch;
  private was: Pad = { btn: 0, x: 0, y: 0 };
  private age = 0;
  private clock = 0;
  private dip = -FORGET;

  constructor(goal: readonly Beat[]) {
    this.goal = goal;
    this.here = new Watch(goal[0]);
    this.first = new Watch(goal[0]);
  }

  read({ input: { btn, x, y } }: Fighter): void {
    const pad = { btn, x, y };
    const { was, here, first } = this;
    this.clock++;
    if (++this.age > FORGET) this.turn(0);
    const [met, anew] = [here, first].map((o) => o.met(pad, was, this.clock, this.dip));
    if (met) this.turn(this.at + 1);
    else if (anew && this.at) this.turn(1);
    if (y < 0) this.dip = this.clock;
    this.was = pad;
  }

  finish(): void {
    this.turn(this.goal.length);
    this.age = FORGET - SHOWN;
  }

  clear(): void {
    this.turn(0);
  }

  private turn(at: number): void {
    this.at = at;
    this.age = 0;
    this.here = new Watch(this.goal[at]);
  }
}

const TALL = 40;
const SIZE = 28;
const GAP = 10;
const NEXT = 30;

interface Piece {
  wide: number;
  draw: (x: number, y: number, lit: boolean) => void;
}

export class Score {
  private readonly b: Brush;
  private readonly name: (a: Action) => string;

  constructor(b: Brush, name: (a: Action) => string) {
    this.b = b;
    this.name = name;
  }

  private chip(wide: number, fill: (x: number, y: number) => void): Piece {
    return {
      wide,
      draw: (x, y, lit) => {
        this.b.slab(x, y, wide, TALL, lit ? SEA : SALT);
        fill(x + (wide + TALL * LEAN) / 2, y);
      },
    };
  }

  private word(s: string): Piece {
    const { b } = this;
    return {
      wide: b.sayLong(s, SIZE),
      draw: (x, y, lit) => void b.say(s, x + 4, y + 31, SIZE, lit ? SEA : SALT),
    };
  }

  private sign(s: string): Piece {
    const { b } = this;
    return {
      wide: b.figureLong(s, 34),
      draw: (x, y, lit) => void b.figure(s, x + 2, y + 32, 34, lit ? SEA : SALT),
    };
  }

  private key(s: string): Piece {
    const { b } = this;
    const wide = capLong(b, s, TALL);
    return this.chip(wide, (x, y) =>
      b.say(s, x, y + TALL * 0.8, SIZE, INK, { align: "center", room: wide - 10 }),
    );
  }

  private stick(stick: Stick): Piece {
    const k = TALL / 4.6;
    return this.chip(stick === "side" || stick === "guard" ? 56 : 48, (x, y) => {
      for (const points of arrowsOf(stick))
        this.b.area(
          points.map(([u, v]) => [x + u * k, y + TALL / 2 + v * k]),
          INK,
        );
    });
  }

  private pieces({ when, stick, keys = [], how, hold }: Beat): Piece[] {
    const plus = this.sign("+");
    const chips = [
      ...(stick ? [this.stick(stick)] : []),
      ...keys.map((a) => this.key(this.name(a))),
    ];
    return [
      ...(when ? [this.word(when)] : []),
      ...chips.flatMap((c, i) => (i ? [plus, c] : [c])),
      ...(how ? [how === "twice" ? this.sign(HOW.twice) : this.word(HOW.free)] : []),
      ...(hold
        ? [{ wide: 64, draw: (x: number, y: number, lit: boolean) => this.bar(x, y, lit) }]
        : []),
    ];
  }

  private bar(x: number, y: number, lit: boolean): void {
    this.b.slab(x, y + 13, 64, 14, lit ? SEA : SALT);
  }

  private lines(goal: readonly Beat[]): { pieces: Piece[]; wide: number }[] {
    return goal.map((beat) => {
      const pieces = this.pieces(beat);
      return { pieces, wide: pieces.reduce((n, p) => n + p.wide + GAP, -GAP) };
    });
  }

  long(goal: readonly Beat[]): number {
    return this.lines(goal).reduce((n, l) => n + l.wide + NEXT, -NEXT);
  }

  draw(goal: readonly Beat[], at: number, x: number, y: number): void {
    const { b } = this;
    let u = x;
    this.lines(goal).forEach(({ pieces, wide }, i) => {
      if (i) {
        const [cx, cy] = [u - NEXT / 2 + 5, y + TALL / 2];
        b.area(
          [
            [cx + 7, cy],
            [cx - 5, cy - 8],
            [cx - 5, cy + 8],
          ],
          alpha(SALT, 0.6),
        );
      }
      let v = u;
      for (const p of pieces) {
        p.draw(v, y, i < at);
        v += p.wide + GAP;
      }
      u += wide + NEXT;
    });
  }
}
