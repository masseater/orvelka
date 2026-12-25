import {
  ALERT,
  GOLD,
  INK,
  SALT,
  SEA,
  alpha,
  strokesFor,
  trace,
  type Brush,
} from "#/lettering/index.ts";
import { running, seam, type Exit } from "#/links.ts";
import { BTN, ST, bySlot, meleeOf, unpackPad, type SimEvent, type World } from "#/sim/index.ts";
import { techOf } from "#/techniques.ts";
import { CARDS, SYSTEM, derived, type MoveCard } from "#/tuning/index.ts";
import { words } from "#/words.ts";

const KEEP = 24;
const LATE = 45;
const SAYS = words(
  {
    step: "ステップ",
    dash: "ダッシュ",
    morph: "変形",
    burst: "覚醒",
    ukemi: "受け身",
    load: "装填",
    jumps: ["ジャンプ", "慣性ジャンプ", "低い慣性ジャンプ", "起き上がり"],
    guard: "盾",
    blow: (n: number) => `${n}段目`,
  },
  {
    step: "Step",
    dash: "Dash",
    morph: "Transform",
    burst: "Burst",
    ukemi: "Tech",
    load: "Reload",
    jumps: ["Jump", "Momentum jump", "Low momentum jump", "Get up"],
    guard: "Guard",
    blow: (n) => `Hit ${n}`,
  },
);
const { step, dash, morph, burst, ukemi, load } = SAYS;
const COMMAND: Partial<Record<SimEvent["t"], string>> = { step, dash, morph, burst, ukemi, load };

type Tie = Exit | "on";

interface Feat {
  text: string;
  card: MoveCard | null;
  tie: Tie | null;
  born: number;
}

interface Rung {
  x: number;
  y: number;
  btn: number;
  held: number;
  pressed: boolean;
  feats: Feat[];
}

export class KeyLog {
  readonly rungs: Rung[] = [];
  private clock = 0;
  private was: MoveCard | null = null;
  private left: { card: MoveCard; at: number } | null = null;
  private joint: { to: string; from: MoveCard | null; at: number } | null = null;
  private stage = 0;
  private guards = false;

  clear(): void {
    this.rungs.length = 0;
    this.was = this.left = this.joint = null;
  }

  feed(word: number): void {
    const { x, y, btn: all } = unpackPad(word);
    const btn = all & ~BTN.order;
    const top = this.rungs[0];
    if (top && top.x === x && top.y === y && top.btn === btn) {
      top.held++;
      return;
    }
    this.rungs.unshift({ x, y, btn, held: 1, pressed: (btn & ~(top?.btn ?? 0)) > 0, feats: [] });
    if (this.rungs.length > KEEP) this.rungs.pop();
  }

  watch(w: World, slot: number): void {
    const f = bySlot(w, slot)!;
    const now = running(f);
    this.clock++;
    if (this.was && this.was !== now) this.left = { card: this.was, at: this.clock };
    for (const e of w.events) if (e.a === slot) this.hear(e);
    const guards = f.state === ST.guard;
    if (guards && !this.guards) this.raise(SAYS.guard, null, this.since(0) && "leave", true);
    this.guards = guards;
    const stage = f.meleeKey && !meleeOf(f)!.auto ? f.meleeStage : 0;
    if (now === this.was && stage > this.stage) this.raise(SAYS.blow(stage + 1), null, "on");
    this.stage = stage;
    this.was = now;
  }

  private since(frames: number): MoveCard | null {
    return this.left && this.clock - this.left.at <= frames ? this.left.card : null;
  }

  private hear({ t, s, v }: SimEvent): void {
    if (t === "cancel") this.joint = { to: s, from: this.was, at: this.clock };
    else if (t === "charge" || t === "super") {
      const card = CARDS.get(s)!;
      const { joint } = this;
      const from =
        joint?.to === s && this.clock - joint.at <= 1
          ? joint.from
          : derived(card) || t === "super"
            ? this.since(1)
            : null;
      this.raise(
        techOf(card.def),
        card,
        from && (seam(from, card) ?? "on"),
        card.weapon === "chargeShot" || card.weapon === "chargeMelee" || card.weapon === "counter",
      );
    } else if (t === "jump") {
      const from = this.since(v === 1 || v === 2 ? SYSTEM.input.hopSettled + 1 : 0);
      if (v || from) this.raise(SAYS.jumps[v]!, null, from && "leave");
    } else if (COMMAND[t] && !(t === "morph" && !v) && !(t === "load" && v))
      this.raise(
        COMMAND[t],
        null,
        this.since(0) && (t === "burst" || t === "load" ? "on" : "leave"),
        t === "step",
      );
  }

  private raise(text: string, card: MoveCard | null, tie: Tie | null, latest = false): void {
    const { rungs } = this;
    let at = 0;
    for (
      let i = 0, back = 0;
      !latest && i < rungs.length && back < LATE;
      back += rungs[i++]!.held
    ) {
      if (rungs[i]!.pressed) at = i;
      if (rungs[i]!.pressed || rungs[i]!.feats.length) break;
    }
    rungs[at]?.feats.push({ text, card, tie, born: this.clock });
  }

  draw(b: Brush): void {
    const end = TOP + ROWS * STEP;
    const { g } = b;
    g.save();
    g.beginPath();
    g.rect(0, TOP - 2, 560, end - TOP + 2);
    g.clip();
    this.rungs.forEach((r, i) => rung(b, r, TOP + i * STEP));
    const feats = this.rungs.flatMap((r, i) =>
      r.feats.map((f, k) => ({ f, k, y: TOP + i * STEP + HIGH / 2 })).reverse(),
    );
    feats.forEach(({ f, y }, i) => {
      const older = feats[i + 1];
      if (!f.tie || older?.y === y) return;
      for (const [wide, color] of [
        [10, alpha(INK, 0.86)],
        [5, TIE[f.tie]],
      ] as const) {
        g.fillStyle = color;
        g.fillRect(MAST - wide / 2, y, wide, (older?.y ?? end) - y);
      }
    });
    this.rungs.forEach((r, i) => this.flags(b, r.feats, TOP + i * STEP));
    g.restore();
  }

  private flags(b: Brush, feats: readonly Feat[], y: number): void {
    const mid = y + HIGH / 2;
    let x = MAST + 12;
    for (const { text, card, tie, born } of feats) {
      const fresh = this.clock - born < 8;
      const lead = card ? (derived(card) ? 48 : 36) : 14;
      const long = Math.min(b.sayLong(text, 18), 208);
      const ink = fresh ? INK : SALT;
      b.slab(x, y, lead + long + 12, HIGH, fresh ? SALT : alpha(INK, card ? 0.88 : 0.66));
      if (card) trace(b.g, strokesFor(card.def), x + lead - 15, mid, 0.58, ink);
      if (card && derived(card))
        b.area(
          [
            [x + 9, mid - 6],
            [x + 18, mid],
            [x + 9, mid + 6],
          ],
          ink,
        );
      b.say(text, x + lead + 2, mid + 6.5, 18, ink, { room: long + 1 });
      b.slab(MAST - 8, mid - 8, 13, 16, alpha(INK, 0.86));
      b.slab(MAST - 5, mid - 5, 9, 10, tie ? TIE[tie] : SALT);
      x += lead + long + 18;
    }
  }
}

const [TOP, STEP, ROWS, MAST] = [140, 28, 14, 222];
const HIGH = STEP - 2;
const TIE: Record<Tie, string> = { leave: SEA, enter: ALERT, fall: GOLD, on: SALT };
const CHIPS: readonly [string, string, number][] = [
  ["A", SALT, BTN.shot | BTN.sub | BTN.spShot | BTN.burst],
  ["B", ALERT, BTN.melee | BTN.sub | BTN.spMelee | BTN.burst],
  ["C", SEA, BTN.jump | BTN.spShot | BTN.spMelee | BTN.burst],
  ["D", GOLD, BTN.search],
];
const ARROW: readonly (readonly [number, number])[] = [
  [-9.5, -3.4],
  [1, -3.4],
  [1, -9],
  [11, 0],
  [1, 9],
  [1, 3.4],
  [-9.5, 3.4],
];

function rung(b: Brush, { x, y, btn, held }: Rung, top: number): void {
  const mid = top + HIGH / 2;
  b.slab(18, top, 186, HIGH, alpha(INK, btn ? 0.88 : 0.66));
  b.figure(String(Math.min(99, held)), 58, mid + 9, 26, SALT, { align: "right" });
  if (x || y) {
    const a = Math.atan2(-y, x);
    b.area(
      ARROW.map(
        ([u, v]) =>
          [
            82 + u * Math.cos(a) - v * Math.sin(a),
            mid + u * Math.sin(a) + v * Math.cos(a),
          ] as const,
      ),
      SALT,
    );
  } else b.slab(77, mid - 3, 9, 6, alpha(SALT, 0.4));
  CHIPS.filter(([, , bits]) => btn & bits).forEach(([name, color], i) => {
    b.slab(102 + i * 25, top + 3, 21, HIGH - 6, color);
    b.figure(name, 114.5 + i * 25, mid + 9, 26, INK, { align: "center" });
  });
}
