import {
  BODY,
  GOLD,
  INK,
  ROSE,
  SALT,
  SEA,
  alpha,
  strokesFor,
  trace,
  type Brush,
} from "#/lettering/index.ts";
import { running, seam, type Exit } from "#/links.ts";
import { BTN, ST, bySlot, meleeOf, unpackPad, type SimEvent, type World } from "#/sim/index.ts";
import { CARDS, SYSTEM, derived, type MoveCard } from "#/tuning/index.ts";

const KEEP = 24;
const LATE = 45;
const COMMAND: Partial<Record<SimEvent["t"], string>> = {
  step: "ステップ",
  dash: "ダッシュ",
  morph: "変形",
  burst: "覚醒",
  ukemi: "受け身",
  load: "装填",
};
const JUMP = ["ジャンプ", "慣性ジャンプ", "低い慣性ジャンプ", "起き上がり"];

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
    if (guards && !this.guards) this.raise("盾", null, this.since(0) && "leave", true);
    this.guards = guards;
    const stage = f.meleeKey && !meleeOf(f)!.auto ? f.meleeStage : 0;
    if (now === this.was && stage > this.stage) this.raise(`${stage + 1}段目`, null, "on");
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
        card.def.label,
        card,
        from && (seam(from, card) ?? "on"),
        card.weapon === "chargeShot" || card.weapon === "chargeMelee" || card.weapon === "counter",
      );
    } else if (t === "jump") {
      const from = this.since(v === 1 || v === 2 ? SYSTEM.input.hopSettled + 1 : 0);
      if (v || from) this.raise(JUMP[v]!, null, from && "leave");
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
    const { g } = b;
    const end = TOP + ROWS * STEP;
    b.part(0, TOP - 2, 520, end - TOP + 2, () => {
      this.rungs.forEach((r, i) => rung(b, r, TOP + i * STEP));
      const feats = this.rungs.flatMap((r, i) =>
        r.feats.map((f, k) => ({ f, k, y: TOP + i * STEP + (STEP - GAP) / 2 })).reverse(),
      );
      feats.forEach(({ f, y }, i) => {
        const older = feats[i + 1];
        if (!f.tie || older?.y === y) return;
        for (const [wide, color] of [
          [9, alpha(INK, 0.8)],
          [5, TIE[f.tie]],
        ] as const) {
          g.fillStyle = color;
          g.fillRect(MAST - wide / 2, y, wide, (older?.y ?? end) - y);
        }
      });
      this.rungs.forEach((r, i) => this.flags(b, r.feats, TOP + i * STEP));
    });
  }

  private flags(b: Brush, feats: readonly Feat[], y: number): void {
    const { g } = b;
    let x = MAST + 14;
    const high = STEP - GAP;
    const mid = y + high / 2;
    for (const { text, card, tie, born } of feats) {
      const fresh = this.clock - born < 8;
      const size = card ? 18 : 16;
      const lead = card ? (derived(card) ? 44 : 32) : 10;
      const long = Math.min(b.wide(text, size, BODY), 208);
      const ink = fresh ? INK : card ? SALT : alpha(SALT, 0.86);
      g.fillStyle = fresh ? SALT : alpha(INK, card ? 0.84 : 0.56);
      g.fillRect(x, y, lead + long + 10, high);
      if (card) trace(g, strokesFor(card.def), x + lead - 15, mid, 0.58, ink);
      if (card && derived(card))
        b.area(
          [
            [x + 6, mid - 6],
            [x + 15, mid],
            [x + 6, mid + 6],
          ],
          ink,
        );
      b.fit(text, x + lead, mid + size * 0.36, size, long + 1, ink);
      b.bolts([[MAST, mid]], alpha(INK, 0.8), 8);
      b.bolts([[MAST, mid]], tie ? TIE[tie] : SALT, 5.5);
      x += lead + long + 14;
    }
  }
}

const [TOP, STEP, GAP, ROWS, MAST] = [112, 28, 2, 15, 226];
const TIE: Record<Tie, string> = { leave: SEA, enter: ROSE, fall: GOLD, on: SALT };
const DISCS: readonly [string, string, number][] = [
  ["A", GOLD, BTN.shot | BTN.sub | BTN.spShot | BTN.burst],
  ["B", ROSE, BTN.melee | BTN.sub | BTN.spMelee | BTN.burst],
  ["C", SEA, BTN.jump | BTN.spShot | BTN.spMelee | BTN.burst],
  ["D", SALT, BTN.search],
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
  const { g } = b;
  const mid = top + (STEP - GAP) / 2;
  g.fillStyle = alpha(INK, btn ? 0.8 : 0.52);
  g.fillRect(22, top, 190, STEP - GAP);
  b.text(String(Math.min(99, held)), 60, mid + 7.5, 21, SALT, "right");
  if (x || y) {
    const a = Math.atan2(-y, x);
    b.area(
      ARROW.map(
        ([u, v]) =>
          [
            84 + u * Math.cos(a) - v * Math.sin(a),
            mid + u * Math.sin(a) + v * Math.cos(a),
          ] as const,
      ),
      SALT,
    );
  } else {
    b.bolts([[84, mid]], alpha(SALT, 0.22), 10);
    b.text("N", 84, mid + 5.5, 15, SALT, "center");
  }
  DISCS.filter(([, , bits]) => btn & bits).forEach(([name, color], i) => {
    b.bolts([[116 + i * 26, mid]], color, 11);
    b.text(name, 116 + i * 26, mid + 6.3, 17, name === "B" ? SALT : INK, "center");
  });
}
